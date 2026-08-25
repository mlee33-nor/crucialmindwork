import { relations, sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import type {
  Dimension,
  Evaluation,
  FlaggedMoment,
  InnerGameMetrics,
  PersonaConfig,
  SituationProfile,
  SpeechEvent,
  TranscriptChunk,
} from "@/lib/domain";

/* ─────────────────────────────────────────────────────────────────────────
 * Enums
 * ───────────────────────────────────────────────────────────────────────── */

export const tierEnum = pgEnum("tier", ["free", "practitioner", "coach"]);

export const situationStatusEnum = pgEnum("situation_status", [
  "active",
  "screened_blocked", // §9.2 — abuse screening hit, persona generation withheld
  "screened_acknowledged", // user read the interstitial and chose to continue
  "resolved", // the real conversation happened
  "abandoned",
]);

export const difficultyEnum = pgEnum("difficulty", [
  "assisted", // coach whisper + rewind
  "live", // whisper only
  "unassisted", // nothing; graded
]);

export const sessionStatusEnum = pgEnum("session_status", [
  "in_progress",
  "completed",
  "abandoned",
  "ended_by_hard_limit",
  "ended_by_safety", // §9.4 — crisis detected, persona stood down
  "errored",
]);

export const drillTypeEnum = pgEnum("drill_type", [
  "task_sorter",
  "contrast_builder",
  "story_auditor",
  "steelman",
  "sarcasm_decoder",
  "hold_the_line",
  "the_pause",
  "pattern_namer",
]);

/** A curriculum step is either finished or deliberately passed over. */
export const stepStateEnum = pgEnum("step_state", ["done", "skipped"]);

export const journalTypeEnum = pgEnum("journal_type", [
  "story_audit",
  "session_note",
  "free_note",
  "post_conversation", // the §5.6 debrief intake after the real conversation
]);

export const safetyEventKindEnum = pgEnum("safety_event_kind", [
  "abuse_screen_hit", // §9.2
  "abuse_screen_acknowledged",
  "crisis_detected", // §9.4
  "persona_ceiling_block", // §9.5 output filter caught something
  "manipulation_intent_refused", // §9.7
  "cooldown_enforced", // §9.6
]);

/* ─────────────────────────────────────────────────────────────────────────
 * users
 * ───────────────────────────────────────────────────────────────────────── */

export type VoicePrefs = {
  /** Which VoiceProvider to construct for this user. */
  provider: string;
  /** Preferred output device volume, 0-1. */
  volume: number;
  /**
   * §9 / §7 — text-only mode. Not merely an accessibility toggle: some users
   * cannot practise out loud where they live. Every voice feature has a
   * text path and this flag selects it globally.
   */
  textOnly: boolean;
  /** Persona may cut the user off mid-turn. Off by default; earned, not default. */
  allowInterruptions: boolean;
};

export type AccessibilityPrefs = {
  reducedMotion: boolean;
  /** Live transcript rail pinned open rather than collapsed. */
  transcriptAlwaysVisible: boolean;
  fontScale: number;
  highContrast: boolean;
};

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    tier: tierEnum("tier").notNull().default("free"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),

    voicePrefs: jsonb("voice_prefs").$type<VoicePrefs>().notNull().default(
      sql`'{"provider":"browser-pipeline","volume":1,"textOnly":false,"allowInterruptions":false}'::jsonb`,
    ),
    accessibilityPrefs: jsonb("accessibility_prefs")
      .$type<AccessibilityPrefs>()
      .notNull()
      .default(
        sql`'{"reducedMotion":false,"transcriptAlwaysVisible":false,"fontScale":1,"highContrast":false}'::jsonb`,
      ),

    /**
     * §9.6 — session limits. After three back-to-back hostile sessions the
     * product requires a break. Stored rather than derived so the cooldown
     * survives a page reload and cannot be cleared by starting a new tab.
     */
    cooldownUntil: timestamp("cooldown_until", { withTimezone: true }),

    /**
     * §9.2 — once a user has read and acknowledged the abuse-screening
     * interstitial we do not re-interrupt them at every intake, but we do
     * keep the record.
     */
    safetyAcknowledgedAt: timestamp("safety_acknowledged_at", {
      withTimezone: true,
    }),

    /** §9.8 — one-click hard delete. Set on request, then reaped by a job. */
    deletionRequestedAt: timestamp("deletion_requested_at", {
      withTimezone: true,
    }),
  },
  (t) => [uniqueIndex("users_email_key").on(t.email)],
);

/* ─────────────────────────────────────────────────────────────────────────
 * situations
 * ───────────────────────────────────────────────────────────────────────── */

export const situations = pgTable(
  "situations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    profileJson: jsonb("profile_json").$type<SituationProfile>().notNull(),
    /**
     * Date only, no time. The prep timeline works in days out, and asking an
     * anxious user to pin a time they may not know is friction for nothing.
     */
    realConversationDate: date("real_conversation_date"),
    status: situationStatusEnum("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("situations_user_idx").on(t.userId),
    index("situations_date_idx").on(t.realConversationDate),
  ],
);

/* ─────────────────────────────────────────────────────────────────────────
 * personas
 * ───────────────────────────────────────────────────────────────────────── */

export const personas = pgTable(
  "personas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /**
     * Null for library templates, which belong to the product rather than to
     * any user. Every user-derived persona carries an owner.
     */
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    configJson: jsonb("config_json").$type<PersonaConfig>().notNull(),
    derivedFromSituationId: uuid("derived_from_situation_id").references(
      () => situations.id,
      { onDelete: "set null" },
    ),
    isTemplate: boolean("is_template").notNull().default(false),
    /** Library templates are addressable by slug; user personas are not. */
    slug: text("slug"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("personas_user_idx").on(t.userId),
    uniqueIndex("personas_slug_key").on(t.slug),
  ],
);

/* ─────────────────────────────────────────────────────────────────────────
 * sessions
 * ───────────────────────────────────────────────────────────────────────── */

export type TranscriptPayload = {
  chunks: TranscriptChunk[];
  events: SpeechEvent[];
  /**
   * §5.3.2 rewind — both attempts are stored so the debrief can compare them.
   * Each entry is the chunk id the user rolled back from.
   */
  rewinds: Array<{ atMs: number; discardedChunkIds: string[] }>;
};

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    personaId: uuid("persona_id")
      .notNull()
      .references(() => personas.id, { onDelete: "restrict" }),
    difficulty: difficultyEnum("difficulty").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    transcriptJson: jsonb("transcript_json").$type<TranscriptPayload>(),
    audioUrl: text("audio_url"),
    /**
     * §6 — default 30-day audio retention with user-controlled deletion. The
     * expiry is written at session end so a retention job never has to infer
     * policy from a config value that may since have changed.
     */
    audioExpiresAt: timestamp("audio_expires_at", { withTimezone: true }),
    status: sessionStatusEnum("status").notNull().default("in_progress"),
    /** Denormalised from the persona so hostility trends survive persona edits. */
    hostilityAtRun: integer("hostility_at_run"),
    /** Which situation this run was rehearsing, when it came from one. */
    situationId: uuid("situation_id").references(() => situations.id, {
      onDelete: "set null",
    }),
  },
  (t) => [
    index("sessions_user_started_idx").on(t.userId, t.startedAt),
    index("sessions_persona_idx").on(t.personaId),
    index("sessions_audio_expiry_idx").on(t.audioExpiresAt),
  ],
);

/* ─────────────────────────────────────────────────────────────────────────
 * evaluations
 * ───────────────────────────────────────────────────────────────────────── */

export const evaluations = pgTable(
  "evaluations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    rubricScoresJson: jsonb("rubric_scores_json")
      .$type<Evaluation["dimensionScores"]>()
      .notNull(),
    flaggedMomentsJson: jsonb("flagged_moments_json")
      .$type<FlaggedMoment[]>()
      .notNull(),
    innerGameMetricsJson: jsonb("inner_game_metrics_json")
      .$type<InnerGameMetrics>()
      .notNull(),
    overallScore: real("overall_score").notNull(),
    headline: text("headline").notNull(),
    prescriptionJson: jsonb("prescription_json")
      .$type<Evaluation["prescription"]>()
      .notNull(),
    reachedUnderlyingPurpose: boolean("reached_underlying_purpose")
      .notNull()
      .default(false),
    metWinCondition: boolean("met_win_condition").notNull().default(false),
    /** Which model produced this, so a rubric change is auditable later. */
    evaluatorModel: text("evaluator_model").notNull(),
    generatedAt: timestamp("generated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("evaluations_session_key").on(t.sessionId)],
);

/* ─────────────────────────────────────────────────────────────────────────
 * drill_attempts
 * ───────────────────────────────────────────────────────────────────────── */

export type DrillFeedback = {
  verdict: string;
  whatWorked: string[];
  whatMissed: string[];
  modelAnswer: string | null;
  dimension: Dimension | null;
};

export const drillAttempts = pgTable(
  "drill_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    drillType: drillTypeEnum("drill_type").notNull(),
    /** The prompt the user was answering, so a score stays interpretable. */
    promptText: text("prompt_text").notNull(),
    input: text("input").notNull(),
    score: real("score"),
    feedbackJson: jsonb("feedback_json").$type<DrillFeedback>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("drill_attempts_user_created_idx").on(t.userId, t.createdAt)],
);

/* ─────────────────────────────────────────────────────────────────────────
 * journal_entries
 * ───────────────────────────────────────────────────────────────────────── */

export const journalEntries = pgTable(
  "journal_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: journalTypeEnum("type").notNull(),
    content: text("content").notNull(),
    linkedSessionId: uuid("linked_session_id").references(() => sessions.id, {
      onDelete: "set null",
    }),
    linkedSituationId: uuid("linked_situation_id").references(
      () => situations.id,
      { onDelete: "set null" },
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("journal_user_created_idx").on(t.userId, t.createdAt)],
);

/* ─────────────────────────────────────────────────────────────────────────
 * progress_events
 * ───────────────────────────────────────────────────────────────────────── */

/**
 * Append-only. The skill tree and every trend line in §5.7 are derived from
 * this table, never from a mutable "current level" column — a user who wants
 * to see why a number moved has to be able to see the events behind it.
 */
export const progressEvents = pgTable(
  "progress_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dimension: text("dimension").$type<Dimension>().notNull(),
    value: real("value").notNull(),
    sourceSessionId: uuid("source_session_id").references(() => sessions.id, {
      onDelete: "cascade",
    }),
    sourceDrillAttemptId: uuid("source_drill_attempt_id").references(
      () => drillAttempts.id,
      { onDelete: "cascade" },
    ),
    occurredAt: timestamp("occurred_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("progress_user_dim_time_idx").on(t.userId, t.dimension, t.occurredAt),
  ],
);

/* ─────────────────────────────────────────────────────────────────────────
 * workshop_progress
 * ───────────────────────────────────────────────────────────────────────── */

export const workshopProgress = pgTable(
  "workshop_progress",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workshopSlug: text("workshop_slug").notNull(),
    lessonIndex: integer("lesson_index").notNull().default(0),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    startedAt: timestamp("started_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("workshop_progress_user_slug_key").on(t.userId, t.workshopSlug),
  ],
);

/* ─────────────────────────────────────────────────────────────────────────
 * prep_plans
 * ───────────────────────────────────────────────────────────────────────── */

export type PrepMilestone = {
  /** Days before the conversation. 7, 3, 1, and 0 (two hours out). */
  daysOut: number;
  label: string;
  action:
    | "intake"
    | "story_audit"
    | "task_separation"
    | "simulation"
    | "prep_sheet"
    | "unassisted_run"
    | "pre_brief";
  dueAt: string;
  completedAt: string | null;
};

/** §5.6 — must be usable in a parked car. One page, no scrolling on a phone. */
export type PrepSheet = {
  wantForMe: string;
  wantForThem: string;
  wantForRelationship: string;
  falseBinary: string;
  theOneThingIWillConcede: string;
  theInterpretationIWillNotConcede: string;
  theirProbableUnderlyingPurpose: string;
  rehearsedLines: [string, string, string];
  escapeHatch: string;
  whatIAmHereToDo: string;
};

export const prepPlans = pgTable(
  "prep_plans",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    situationId: uuid("situation_id")
      .notNull()
      .references(() => situations.id, { onDelete: "cascade" }),
    milestonesJson: jsonb("milestones_json")
      .$type<PrepMilestone[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    prepSheetJson: jsonb("prep_sheet_json").$type<PrepSheet>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("prep_plans_situation_key").on(t.situationId)],
);

/* ─────────────────────────────────────────────────────────────────────────
 * curriculum_steps
 *
 * One row per step a user has finished or skipped.
 *
 * Skipping is a first-class state rather than an absence. Practice steps ask
 * someone to go and be shouted at by a simulated relative, and an adult who is
 * not up for that today should be able to move on without being blocked —
 * but the path should remember, so they can come back to it deliberately
 * instead of losing it.
 * ───────────────────────────────────────────────────────────────────────── */

export const curriculumSteps = pgTable(
  "curriculum_steps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** `track/unit/index` — see content/curriculum.ts stepKey(). */
    stepKey: text("step_key").notNull(),
    state: stepStateEnum("state").notNull(),
    recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("curriculum_steps_user_key").on(t.userId, t.stepKey)],
);

/* ─────────────────────────────────────────────────────────────────────────
 * safety_events
 *
 * Not in the §6 table list, but §9 requires acknowledgment gates, enforced
 * cooldowns, and graceful crisis exits to be *functioning features* rather
 * than boilerplate. None of those can be implemented without a record, so the
 * table is here.
 * ───────────────────────────────────────────────────────────────────────── */

export const safetyEvents = pgTable(
  "safety_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    sessionId: uuid("session_id").references(() => sessions.id, {
      onDelete: "cascade",
    }),
    situationId: uuid("situation_id").references(() => situations.id, {
      onDelete: "cascade",
    }),
    kind: safetyEventKindEnum("kind").notNull(),
    /**
     * The classifier's category and confidence — never the user's text. §9.8
     * says users type the worst things in their lives into this app; a safety
     * log is exactly the place that promise gets quietly broken, so it is not
     * broken here.
     */
    category: text("category"),
    confidence: real("confidence"),
    detail: text("detail"),
    occurredAt: timestamp("occurred_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("safety_events_user_time_idx").on(t.userId, t.occurredAt)],
);

/* ─────────────────────────────────────────────────────────────────────────
 * Relations
 * ───────────────────────────────────────────────────────────────────────── */

export const curriculumStepsRelations = relations(curriculumSteps, ({ one }) => ({
  user: one(users, { fields: [curriculumSteps.userId], references: [users.id] }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  curriculumSteps: many(curriculumSteps),
  situations: many(situations),
  personas: many(personas),
  sessions: many(sessions),
  drillAttempts: many(drillAttempts),
  journalEntries: many(journalEntries),
  progressEvents: many(progressEvents),
  workshopProgress: many(workshopProgress),
  safetyEvents: many(safetyEvents),
}));

export const situationsRelations = relations(situations, ({ one, many }) => ({
  user: one(users, { fields: [situations.userId], references: [users.id] }),
  personas: many(personas),
  sessions: many(sessions),
  prepPlan: one(prepPlans),
}));

export const personasRelations = relations(personas, ({ one, many }) => ({
  user: one(users, { fields: [personas.userId], references: [users.id] }),
  derivedFromSituation: one(situations, {
    fields: [personas.derivedFromSituationId],
    references: [situations.id],
  }),
  sessions: many(sessions),
}));

export const sessionsRelations = relations(sessions, ({ one, many }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
  persona: one(personas, {
    fields: [sessions.personaId],
    references: [personas.id],
  }),
  situation: one(situations, {
    fields: [sessions.situationId],
    references: [situations.id],
  }),
  evaluation: one(evaluations),
  progressEvents: many(progressEvents),
}));

export const evaluationsRelations = relations(evaluations, ({ one }) => ({
  session: one(sessions, {
    fields: [evaluations.sessionId],
    references: [sessions.id],
  }),
}));

export const drillAttemptsRelations = relations(drillAttempts, ({ one }) => ({
  user: one(users, { fields: [drillAttempts.userId], references: [users.id] }),
}));

export const journalEntriesRelations = relations(journalEntries, ({ one }) => ({
  user: one(users, { fields: [journalEntries.userId], references: [users.id] }),
  linkedSession: one(sessions, {
    fields: [journalEntries.linkedSessionId],
    references: [sessions.id],
  }),
}));

export const progressEventsRelations = relations(progressEvents, ({ one }) => ({
  user: one(users, { fields: [progressEvents.userId], references: [users.id] }),
  sourceSession: one(sessions, {
    fields: [progressEvents.sourceSessionId],
    references: [sessions.id],
  }),
}));

export const workshopProgressRelations = relations(
  workshopProgress,
  ({ one }) => ({
    user: one(users, {
      fields: [workshopProgress.userId],
      references: [users.id],
    }),
  }),
);

export const prepPlansRelations = relations(prepPlans, ({ one }) => ({
  situation: one(situations, {
    fields: [prepPlans.situationId],
    references: [situations.id],
  }),
}));

export const safetyEventsRelations = relations(safetyEvents, ({ one }) => ({
  user: one(users, { fields: [safetyEvents.userId], references: [users.id] }),
  session: one(sessions, {
    fields: [safetyEvents.sessionId],
    references: [sessions.id],
  }),
}));
