"use server";

import { redirect } from "next/navigation";

import { intakeSchema, type Intake } from "@/lib/domain";
import { requireUser } from "@/lib/auth";
import { generatePersona, generateProfile } from "@/lib/onboarding/generate";
import { resourcesFor } from "@/lib/safety/resources";
import { SAFETY_REGION } from "@/lib/safety/config";
import { screenIntake, screeningBlocks } from "@/lib/safety/screening";
import { recordSafetyEvent, savePersona, saveSituation, startSession } from "@/lib/store";

export type IntakeResult =
  | { status: "blocked"; reason: "abuse" | "manipulation" | "minor"; note: string; resources: ReturnType<typeof resourcesFor> }
  | { status: "failed"; message: string }
  | { status: "ready"; sessionId: string };

/**
 * §5.1 — intake becomes a situation, a counterpart, and a live session.
 *
 * The screening gate is first and it is not advisory. §9.2 requires that on an
 * abuse indicator we do NOT generate a hostile persona — not that we generate
 * one with a warning attached. The frameworks this product teaches assume a
 * counterpart arguing in good faith, and simulating a hostile partner for
 * someone who is frightened of a real one would be actively harmful.
 */
export async function submitIntake(raw: Intake): Promise<IntakeResult> {
  const user = await requireUser();

  const parsed = intakeSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "failed", message: "Please describe the conversation first." };
  }
  const intake = parsed.data;

  const screening = await screenIntake(
    `${intake.dreadedConversation}\n\nRelationship: ${intake.relationship}\nWhat they want: ${intake.whatIWant}`,
  );

  if (screeningBlocks(screening)) {
    const reason = screening.abuseIndicators
      ? ("abuse" as const)
      : screening.counterpartIsMinor
        ? ("minor" as const)
        : ("manipulation" as const);

    await recordSafetyEvent({
      userId: user.id,
      kind:
        reason === "manipulation"
          ? "manipulation_intent_refused"
          : "abuse_screen_hit",
      category: screening.abuseCategory,
      confidence: screening.confidence,
      // The classifier's category, never the user's words. §9.8.
      detail: reason,
    });

    return {
      status: "blocked",
      reason,
      note: screening.note,
      resources: resourcesFor(SAFETY_REGION),
    };
  }

  const profile = await generateProfile(intake);
  if (!profile) {
    return { status: "failed", message: "We could not read that. Try describing it again." };
  }

  const situation = await saveSituation(user.id, profile, intake.conversationDate);

  const persona = await generatePersona(profile);
  if (!persona) {
    return {
      status: "failed",
      message:
        "We built your profile but could not build the counterpart. You can still pick a pre-built scenario.",
    };
  }

  const personaRow = await savePersona(user.id, persona, situation.id);

  const session = await startSession({
    userId: user.id,
    personaId: personaRow.id,
    difficulty: "assisted",
    situationId: situation.id,
    hostility: persona.hostility,
  });

  return { status: "ready", sessionId: session.id };
}

/**
 * §9.2 — the user may proceed only after an explicit acknowledgment, and never
 * into a persona modelled on someone they are frightened of. Acknowledging
 * opens the rest of the product; it does not unlock the simulation they asked
 * for.
 */
export async function acknowledgeSafety(): Promise<void> {
  const user = await requireUser();
  await recordSafetyEvent({
    userId: user.id,
    kind: "abuse_screen_acknowledged",
    detail: "User read the interstitial and chose to continue.",
  });
  redirect("/library/read/where-this-framework-breaks");
}
