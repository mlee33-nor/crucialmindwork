"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import type { Difficulty, SpeechEvent, TranscriptChunk } from "@/lib/domain";
import type { ProsodyReading } from "@/lib/prosody";
import { requireUser } from "@/lib/auth";
import { LIBRARY_PERSONAS, type LibraryPersonaKey } from "@/lib/persona/library";
import {
  checkCooldown,
  finishSession,
  latestSituation,
  listPersonas,
  savePersona,
  startSession,
} from "@/lib/store";

/**
 * Begin a session and go straight into it.
 *
 * A library scenario is materialised into a persona row on first use rather
 * than referenced by key. Sessions carry a foreign key to a persona, and the
 * debrief has to show exactly the counterpart the user faced — if a library
 * character were later edited, every past debrief referencing it would quietly
 * become wrong about what happened.
 */
export async function beginSession(formData: FormData): Promise<void> {
  const user = await requireUser();

  const cooldown = await checkCooldown(user.id);
  if (cooldown.blocked) redirect("/dashboard");

  const difficulty = (formData.get("difficulty") as Difficulty) || "live";
  const source = String(formData.get("source") ?? "library");

  let personaId: string;
  let hostility: number;
  let situationId: string | null = null;

  if (source === "situation") {
    const situation = await latestSituation(user.id);
    if (!situation) redirect("/onboarding");

    const existing = await listPersonas(user.id);
    const derived = existing.find((p) => p.derivedFromSituationId === situation.id);
    if (!derived) redirect("/onboarding");

    personaId = derived.id;
    hostility = derived.configJson.hostility;
    situationId = situation.id;
  } else {
    const key = String(formData.get("personaKey") ?? "raymond") as LibraryPersonaKey;
    const template = LIBRARY_PERSONAS[key];
    if (!template) redirect("/simulator");

    // Hostility can be dialled up on a rerun without editing the character.
    const requested = Number(formData.get("hostility") ?? template.hostility);
    const config = {
      ...template,
      hostility: Math.min(5, Math.max(1, requested)) as 1 | 2 | 3 | 4 | 5,
    };

    const persona = await savePersona(user.id, config);
    personaId = persona.id;
    hostility = config.hostility;
  }

  const session = await startSession({
    userId: user.id,
    personaId,
    difficulty,
    situationId,
    hostility,
  });

  redirect(`/simulator/${session.id}`);
}

export type EndSessionResult = { evaluated: boolean };

/**
 * End a session: persist the transcript, then score it.
 *
 * Called from the browser with everything the session produced. The transcript
 * is written before the evaluator runs and survives its failure — a model call
 * that times out should cost the user a debrief they can regenerate, not the
 * record of what they actually said.
 */
export async function endSession(args: {
  sessionId: string;
  chunks: TranscriptChunk[];
  events: SpeechEvent[];
  userReadings: ProsodyReading[];
  personaReadings: ProsodyReading[];
  endedBy: "user" | "timebox" | "hard-limit" | "safety" | "error";
}): Promise<EndSessionResult> {
  const user = await requireUser();

  const evaluation = await finishSession({
    sessionId: args.sessionId,
    userId: user.id,
    chunks: args.chunks,
    events: args.events,
    userReadings: args.userReadings,
    personaReadings: args.personaReadings,
    endedBy: args.endedBy,
  });

  revalidatePath("/dashboard");
  revalidatePath("/progress");

  return { evaluated: Boolean(evaluation) };
}
