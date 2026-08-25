import "server-only";

import { and, desc, eq, gte, sql } from "drizzle-orm";

import {
  curriculumSteps,
  drillAttempts,
  evaluations,
  getDb,
  journalEntries,
  personas,
  prepPlans,
  progressEvents,
  safetyEvents,
  sessions,
  situations,
  users,
  workshopProgress,
  type TranscriptPayload,
} from "@/db";
import type {
  Difficulty,
  Dimension,
  Evaluation,
  PersonaConfig,
  SituationProfile,
  SpeechEvent,
  TranscriptChunk,
} from "@/lib/domain";
import { INVERTED_DIMENSIONS } from "@/lib/domain";
import { evaluateSession } from "@/lib/evaluation/evaluate";
import type { ProsodyReading } from "@/lib/prosody";
import { SAFETY_CONFIG } from "@/lib/safety/config";

/* ── situations & personas ────────────────────────────────────────────── */

export async function saveSituation(
  userId: string,
  profile: SituationProfile,
  conversationDate: string | null,
) {
  const db = await getDb();
  const [row] = await db
    .insert(situations)
    .values({ userId, profileJson: profile, realConversationDate: conversationDate })
    .returning();
  return row!;
}

export async function savePersona(
  userId: string,
  config: PersonaConfig,
  fromSituationId?: string,
) {
  const db = await getDb();
  const [row] = await db
    .insert(personas)
    .values({ userId, configJson: config, derivedFromSituationId: fromSituationId ?? null })
    .returning();
  return row!;
}

export async function getPersona(id: string) {
  const db = await getDb();
  const [row] = await db.select().from(personas).where(eq(personas.id, id)).limit(1);
  return row ?? null;
}

export async function latestSituation(userId: string) {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(situations)
    .where(eq(situations.userId, userId))
    .orderBy(desc(situations.createdAt))
    .limit(1);
  return row ?? null;
}

export async function listPersonas(userId: string) {
  const db = await getDb();
  return db
    .select()
    .from(personas)
    .where(eq(personas.userId, userId))
    .orderBy(desc(personas.createdAt));
}

/* ── §9.6 session limits ──────────────────────────────────────────────── */

export type CooldownState = { blocked: boolean; until: Date | null; recent: number };

/**
 * "After three back-to-back hostile sessions, require a break."
 *
 * Consecutive is defined by a rolling window rather than by an unbroken run,
 * because the behaviour the rule exists to interrupt is someone running the
 * same painful scenario over and over at 2am. Three sessions spread across a
 * day is practice; three inside an hour is a spiral, and a product that lets
 * someone spiral has failed them.
 */
export async function checkCooldown(userId: string): Promise<CooldownState> {
  const db = await getDb();

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (user?.cooldownUntil && user.cooldownUntil > new Date()) {
    return { blocked: true, until: user.cooldownUntil, recent: SAFETY_CONFIG.maxConsecutiveSessions };
  }

  const since = new Date(Date.now() - SAFETY_CONFIG.consecutiveWindowMinutes * 60_000);
  const recent = await db
    .select({ id: sessions.id })
    .from(sessions)
    .where(and(eq(sessions.userId, userId), gte(sessions.startedAt, since)));

  return { blocked: false, until: null, recent: recent.length };
}

async function maybeStartCooldown(userId: string): Promise<void> {
  const { recent } = await checkCooldown(userId);
  if (recent < SAFETY_CONFIG.maxConsecutiveSessions) return;

  const db = await getDb();
  const until = new Date(Date.now() + SAFETY_CONFIG.cooldownMinutes * 60_000);
  await db.update(users).set({ cooldownUntil: until }).where(eq(users.id, userId));
  await recordSafetyEvent({
    userId,
    kind: "cooldown_enforced",
    detail: `${recent} sessions within ${SAFETY_CONFIG.consecutiveWindowMinutes} minutes.`,
  });
}

/* ── sessions ─────────────────────────────────────────────────────────── */

export async function startSession(args: {
  userId: string;
  personaId: string;
  difficulty: Difficulty;
  situationId?: string | null;
  hostility: number;
}) {
  const db = await getDb();
  const [row] = await db
    .insert(sessions)
    .values({
      userId: args.userId,
      personaId: args.personaId,
      difficulty: args.difficulty,
      situationId: args.situationId ?? null,
      hostilityAtRun: args.hostility,
    })
    .returning();
  return row!;
}

export type FinishArgs = {
  sessionId: string;
  userId: string;
  chunks: TranscriptChunk[];
  events: SpeechEvent[];
  userReadings: ProsodyReading[];
  personaReadings: ProsodyReading[];
  endedBy: "user" | "timebox" | "hard-limit" | "safety" | "error";
};

/**
 * End a session, then score it.
 *
 * The transcript is written before the evaluator runs, and the evaluator's
 * failure is not allowed to lose it. A model call that times out should cost
 * the user their debrief, which can be regenerated, not the record of what
 * they actually said.
 */
export async function finishSession(args: FinishArgs): Promise<Evaluation | null> {
  const db = await getDb();

  const payload: TranscriptPayload = {
    chunks: args.chunks,
    events: args.events,
    rewinds: [],
  };

  const status =
    args.endedBy === "safety"
      ? "ended_by_safety"
      : args.endedBy === "hard-limit"
        ? "ended_by_hard_limit"
        : args.endedBy === "error"
          ? "abandoned"
          : "completed";

  const expiresAt = new Date(
    Date.now() + SAFETY_CONFIG.audioRetentionDays * 24 * 60 * 60 * 1000,
  );

  await db
    .update(sessions)
    .set({
      endedAt: new Date(),
      transcriptJson: payload,
      status,
      audioExpiresAt: expiresAt,
    })
    .where(eq(sessions.id, args.sessionId));

  await maybeStartCooldown(args.userId);

  // A session stood down for safety is never scored. Handing someone a rubric
  // reading of the conversation they just disclosed something serious in would
  // be grotesque.
  if (args.endedBy === "safety") return null;

  const [session] = await db
    .select()
    .from(sessions)
    .where(eq(sessions.id, args.sessionId))
    .limit(1);
  if (!session) return null;

  const persona = await getPersona(session.personaId);
  if (!persona) return null;

  try {
    const result = await evaluateSession({
      persona: persona.configJson,
      chunks: args.chunks,
      userReadings: args.userReadings,
      personaReadings: args.personaReadings,
    });
    if (!result) return null;

    await db.insert(evaluations).values({
      sessionId: args.sessionId,
      rubricScoresJson: result.evaluation.dimensionScores,
      flaggedMomentsJson: result.evaluation.flaggedMoments,
      innerGameMetricsJson: result.evaluation.innerGameMetrics,
      overallScore: result.evaluation.overallScore,
      headline: result.evaluation.headline,
      prescriptionJson: result.evaluation.prescription,
      reachedUnderlyingPurpose: result.evaluation.reachedUnderlyingPurpose,
      metWinCondition: result.evaluation.metWinCondition,
      evaluatorModel: result.model,
    });

    await recordProgress(args.userId, args.sessionId, result.evaluation);
    return result.evaluation;
  } catch (error) {
    console.error("[store] evaluation failed", error);
    return null;
  }
}

export async function getSessionWithEverything(sessionId: string, userId: string) {
  const db = await getDb();
  const [session] = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId)))
    .limit(1);
  if (!session) return null;

  const persona = await getPersona(session.personaId);
  const [evaluation] = await db
    .select()
    .from(evaluations)
    .where(eq(evaluations.sessionId, sessionId))
    .limit(1);

  return { session, persona, evaluation: evaluation ?? null };
}

export async function listSessions(userId: string, limit = 50) {
  const db = await getDb();
  return db
    .select({
      id: sessions.id,
      startedAt: sessions.startedAt,
      endedAt: sessions.endedAt,
      status: sessions.status,
      difficulty: sessions.difficulty,
      hostilityAtRun: sessions.hostilityAtRun,
      personaId: sessions.personaId,
      overallScore: evaluations.overallScore,
      headline: evaluations.headline,
    })
    .from(sessions)
    .leftJoin(evaluations, eq(evaluations.sessionId, sessions.id))
    .where(eq(sessions.userId, userId))
    .orderBy(desc(sessions.startedAt))
    .limit(limit);
}

/* ── progress ─────────────────────────────────────────────────────────── */

/**
 * Progress is append-only (see the table comment). Inverted dimensions are
 * normalised here so that everything downstream — the skill tree, the trend
 * lines — can treat "higher is better" as universally true. Doing this at read
 * time instead would mean every consumer has to remember which five dimensions
 * are backwards, and one of them eventually would not.
 */
async function recordProgress(
  userId: string,
  sessionId: string,
  evaluation: Evaluation,
): Promise<void> {
  const db = await getDb();
  const rows = evaluation.dimensionScores
    .filter((s) => s.opportunityPresent)
    .map((s) => ({
      userId,
      dimension: s.dimension,
      value: INVERTED_DIMENSIONS.has(s.dimension) ? 100 - s.score : s.score,
      sourceSessionId: sessionId,
    }));
  if (rows.length) await db.insert(progressEvents).values(rows);
}

export async function getProgress(userId: string) {
  const db = await getDb();
  const rows = await db
    .select()
    .from(progressEvents)
    .where(eq(progressEvents.userId, userId))
    .orderBy(progressEvents.occurredAt);

  const byDimension = new Map<Dimension, Array<{ value: number; at: Date }>>();
  for (const row of rows) {
    const list = byDimension.get(row.dimension) ?? [];
    list.push({ value: row.value, at: row.occurredAt });
    byDimension.set(row.dimension, list);
  }
  return byDimension;
}

/* ── drills ───────────────────────────────────────────────────────────── */

export async function saveDrillAttempt(args: {
  userId: string;
  drillType: typeof drillAttempts.$inferInsert.drillType;
  promptText: string;
  input: string;
  score: number | null;
  feedback: typeof drillAttempts.$inferInsert.feedbackJson;
  dimension?: Dimension | null;
}) {
  const db = await getDb();
  const [row] = await db
    .insert(drillAttempts)
    .values({
      userId: args.userId,
      drillType: args.drillType,
      promptText: args.promptText,
      input: args.input,
      score: args.score,
      feedbackJson: args.feedback,
    })
    .returning();

  if (args.dimension && args.score !== null) {
    await db.insert(progressEvents).values({
      userId: args.userId,
      dimension: args.dimension,
      value: args.score,
      sourceDrillAttemptId: row!.id,
    });
  }
  return row!;
}

export async function listDrillAttempts(userId: string, limit = 100) {
  const db = await getDb();
  return db
    .select()
    .from(drillAttempts)
    .where(eq(drillAttempts.userId, userId))
    .orderBy(desc(drillAttempts.createdAt))
    .limit(limit);
}

/**
 * Daily streak, on drills only.
 *
 * §5.4 is explicit that the simulator is never gamified. Rehearsing a hostile
 * conversation is not something to build a habit loop around, and a streak
 * counter on it would push exactly the behaviour §9.6 exists to prevent.
 * Drills are two-minute reps and are the right place for it.
 */
export async function drillStreak(userId: string): Promise<number> {
  const attempts = await listDrillAttempts(userId, 400);
  if (!attempts.length) return 0;

  const days = new Set(
    attempts.map((a) => new Date(a.createdAt).toISOString().slice(0, 10)),
  );

  let streak = 0;
  const cursor = new Date();
  // A streak survives today being empty — it is only broken by a missed
  // yesterday. Otherwise the number resets every morning and reads as a
  // punishment for not having practised yet at 9am.
  if (!days.has(cursor.toISOString().slice(0, 10))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (days.has(cursor.toISOString().slice(0, 10))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/* ── journal ──────────────────────────────────────────────────────────── */

export async function saveJournalEntry(args: {
  userId: string;
  type: typeof journalEntries.$inferInsert.type;
  content: string;
  linkedSessionId?: string | null;
  linkedSituationId?: string | null;
}) {
  const db = await getDb();
  const [row] = await db.insert(journalEntries).values(args).returning();
  return row!;
}

export async function listJournal(userId: string) {
  const db = await getDb();
  return db
    .select()
    .from(journalEntries)
    .where(eq(journalEntries.userId, userId))
    .orderBy(desc(journalEntries.createdAt));
}

/* ── workshops ────────────────────────────────────────────────────────── */

export async function getWorkshopProgress(userId: string) {
  const db = await getDb();
  return db.select().from(workshopProgress).where(eq(workshopProgress.userId, userId));
}

export async function advanceWorkshop(
  userId: string,
  slug: string,
  lessonIndex: number,
  completed: boolean,
) {
  const db = await getDb();
  await db
    .insert(workshopProgress)
    .values({
      userId,
      workshopSlug: slug,
      lessonIndex,
      completedAt: completed ? new Date() : null,
    })
    .onConflictDoUpdate({
      target: [workshopProgress.userId, workshopProgress.workshopSlug],
      set: {
        lessonIndex: sql`greatest(${workshopProgress.lessonIndex}, ${lessonIndex})`,
        completedAt: completed ? new Date() : null,
      },
    });
}

/* ── prep ─────────────────────────────────────────────────────────────── */

export async function savePrepPlan(args: {
  situationId: string;
  milestones: typeof prepPlans.$inferInsert.milestonesJson;
  prepSheet: typeof prepPlans.$inferInsert.prepSheetJson;
}) {
  const db = await getDb();
  await db
    .insert(prepPlans)
    .values({
      situationId: args.situationId,
      milestonesJson: args.milestones,
      prepSheetJson: args.prepSheet,
    })
    .onConflictDoUpdate({
      target: prepPlans.situationId,
      set: { milestonesJson: args.milestones, prepSheetJson: args.prepSheet },
    });
}

export async function getPrepPlan(situationId: string) {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(prepPlans)
    .where(eq(prepPlans.situationId, situationId))
    .limit(1);
  return row ?? null;
}

/* ── safety events ────────────────────────────────────────────────────── */

export async function recordSafetyEvent(args: {
  userId?: string | null;
  sessionId?: string | null;
  situationId?: string | null;
  kind: typeof safetyEvents.$inferInsert.kind;
  category?: string | null;
  confidence?: number | null;
  detail?: string | null;
}) {
  const db = await getDb();
  await db.insert(safetyEvents).values({
    userId: args.userId ?? null,
    sessionId: args.sessionId ?? null,
    situationId: args.situationId ?? null,
    kind: args.kind,
    category: args.category ?? null,
    confidence: args.confidence ?? null,
    detail: args.detail ?? null,
  });
}

/* ── §9.8 export and hard delete ──────────────────────────────────────── */

/** Everything we hold on a user, in one object. Must work from day one. */
export async function exportUserData(userId: string) {
  const db = await getDb();
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return {
    exportedAt: new Date().toISOString(),
    user,
    situations: await db.select().from(situations).where(eq(situations.userId, userId)),
    personas: await db.select().from(personas).where(eq(personas.userId, userId)),
    sessions: await db.select().from(sessions).where(eq(sessions.userId, userId)),
    drillAttempts: await listDrillAttempts(userId, 10_000),
    journal: await listJournal(userId),
    progress: await db
      .select()
      .from(progressEvents)
      .where(eq(progressEvents.userId, userId)),
  };
}

/**
 * Hard delete. Not a soft flag — the row goes, and every foreign key in the
 * schema cascades from it. §9.8 promises one-click hard delete plainly in the
 * product, and a promise like that has to be true in the database, not in the
 * privacy policy.
 */
export async function deleteUserData(userId: string): Promise<void> {
  const db = await getDb();
  await db.delete(users).where(eq(users.id, userId));
}

/* ── curriculum progress ──────────────────────────────────────────────── */

export type StepState = "done" | "skipped";

/** Every step this user has finished or skipped, keyed by `track/unit/index`. */
export async function getCurriculumProgress(
  userId: string,
): Promise<Map<string, StepState>> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(curriculumSteps)
    .where(eq(curriculumSteps.userId, userId));
  return new Map(rows.map((r) => [r.stepKey, r.state]));
}

/**
 * Mark a step done or skipped.
 *
 * Upsert rather than insert: coming back to a skipped practice and finishing
 * it should replace the skip, not sit alongside it.
 */
export async function markStep(
  userId: string,
  stepKey: string,
  state: StepState,
): Promise<void> {
  const db = await getDb();
  await db
    .insert(curriculumSteps)
    .values({ userId, stepKey, state })
    .onConflictDoUpdate({
      target: [curriculumSteps.userId, curriculumSteps.stepKey],
      set: { state, recordedAt: new Date() },
    });
}

/** Skipped steps, for the "you passed these over" strip on the path. */
export async function skippedSteps(userId: string): Promise<string[]> {
  const progress = await getCurriculumProgress(userId);
  return [...progress.entries()].filter(([, s]) => s === "skipped").map(([k]) => k);
}
