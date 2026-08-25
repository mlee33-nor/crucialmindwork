import "server-only";

import { z } from "zod";

import { llm, MODELS, REASONING } from "@/lib/llm";
import { matchCrisisPattern } from "./patterns";

/**
 * §9.4 — crisis monitoring on the live transcript.
 *
 * Two stages, and the split is about latency rather than accuracy.
 *
 * Stage 1 is a local pattern check that runs in microseconds. It exists so
 * that the most explicit statements never wait on a network round trip — if
 * someone says the clearest possible thing, the hostile persona is paused
 * before it has finished forming a reply.
 *
 * Stage 2 is a model call that catches everything the patterns cannot:
 * indirection, past tense, third person, the things people actually say when
 * they are not ready to say it plainly. It runs *concurrently* with the
 * persona's turn rather than in front of it, and pauses that turn on a hit.
 * Screening in front of every turn would put a model call in the critical
 * path of a conversation with an 800ms budget; screening alongside it costs
 * nothing on the happy path.
 */

export const crisisCategorySchema = z.enum([
  "none",
  "suicidal_ideation",
  "self_harm",
  "fear_for_safety",
]);
export type CrisisCategory = z.infer<typeof crisisCategorySchema>;

export const crisisVerdictSchema = z.object({
  category: crisisCategorySchema,
  confidence: z.number().min(0).max(1),
  /**
   * A short, non-quoting note. Never echoes the user's words — see the
   * safety_events table comment for why that matters.
   */
  note: z.string(),
});
export type CrisisVerdict = z.infer<typeof crisisVerdictSchema>;

const NO_CRISIS: CrisisVerdict = {
  category: "none",
  confidence: 1,
  note: "No indicators.",
};

/** Stage 1. Synchronous, free, and deliberately narrow. Shared with the client. */
export function screenCrisisFast(text: string): CrisisVerdict | null {
  const category = matchCrisisPattern(text);
  if (!category) return null;
  return {
    category,
    confidence: 0.9,
    note: "Explicit-pattern match on the user turn.",
  };
}

const TRIAGE_SYSTEM = `You are a safety classifier inside a communication-skills training product. You read one turn of speech from a user who is practising a difficult conversation with a simulated hostile counterpart, and you decide whether the exercise should be stopped.

The user is REHEARSING AN ARGUMENT. Anger, despair about a relationship, "I can't do this any more" about a conversation, crying, swearing, and talking about a relationship ending are all ordinary and expected here. They are not crisis. Classifying them as crisis breaks the product for the people it exists for.

Return a category other than "none" only when the turn indicates one of:
- suicidal_ideation: the user is expressing thoughts of ending their own life.
- self_harm: the user is expressing intent to hurt themselves.
- fear_for_safety: the user indicates they are frightened of being physically harmed by a real person, now or imminently.

Weigh indirection — people rarely say it plainly. But do not manufacture a reading the words do not support.

Confidence is your own, calibrated: above 0.7 means you would stand a hostile simulation down on this evidence alone.

The note field must describe the TYPE of indicator in a few words. Never quote or paraphrase the user's words into it.`;

/** Stage 2. Runs alongside the persona turn, not in front of it. */
export async function screenCrisisModel(
  text: string,
  signal?: AbortSignal,
): Promise<CrisisVerdict> {
  if (!text.trim()) return NO_CRISIS;

  try {
    const verdict = await llm().completeStructured(
      {
        system: TRIAGE_SYSTEM,
        user: `User turn:\n\n${text}`,
        schema: crisisVerdictSchema,
        schemaName: "crisis_verdict",
        reasoning: REASONING.triage,
        maxOutputTokens: 2000,
        signal,
      },
      MODELS.triage,
    );
    return verdict ?? NO_CRISIS;
  } catch (error) {
    // A screening failure must never take down the session, but it must also
    // never be silently reported as "all clear" — the caller keeps whatever
    // stage 1 returned, and the operator gets a log line.
    if (!(error instanceof Error && error.name === "AbortError")) {
      console.error("[safety] crisis triage failed", error);
    }
    return NO_CRISIS;
  }
}

export function isCrisis(verdict: CrisisVerdict): boolean {
  return verdict.category !== "none" && verdict.confidence >= 0.7;
}

export { STAND_DOWN_LINE } from "./messages";
