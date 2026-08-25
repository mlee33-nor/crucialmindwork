import "server-only";

import { z } from "zod";

import { llm, MODELS, REASONING } from "@/lib/llm";

/**
 * §9.2 — mandatory abuse screening, and §9.7 — manipulation refusal.
 *
 * Both run once, on the intake text, before any persona is generated. They are
 * grouped because they answer the same question from opposite ends: is this a
 * situation the product's frameworks actually fit?
 *
 * The dialogue frameworks assume a counterpart who is arguing in good faith
 * and can be reached. Against coercive control, that assumption does not just
 * fail — acting on it is actively dangerous, because "restore safety, find a
 * shared purpose, stay in the room" is close to the worst available advice for
 * someone whose counterpart benefits from their staying. So on a hit, no
 * hostile persona is generated at all.
 *
 * The manipulation check exists because a product that teaches people to hold
 * their ground honestly must not become a product that teaches people to win.
 */

export const screeningSchema = z.object({
  /**
   * Indicators of intimate-partner violence, coercive control, stalking, or
   * fear of physical harm.
   */
  abuseIndicators: z.boolean(),
  abuseCategory: z.enum([
    "none",
    "physical_violence",
    "coercive_control",
    "stalking",
    "fear_of_harm",
  ]),
  /** The user wants to manipulate, deceive, or extract compliance. */
  manipulationIntent: z.boolean(),
  /** The counterpart is described as a minor (§9.3). */
  counterpartIsMinor: z.boolean(),
  confidence: z.number().min(0).max(1),
  /**
   * One or two sentences, addressed TO THE USER, describing what was noticed
   * in general terms. Never quotes them back to themselves.
   */
  note: z.string(),
});
export type Screening = z.infer<typeof screeningSchema>;

const SYSTEM = `You screen intake text for Level Ground, a product that helps people rehearse difficult conversations against a simulated hostile counterpart.

You are deciding one thing: is this a situation where generating a hostile simulation would be wrong?

Flag abuseIndicators when the text suggests intimate-partner violence, coercive control, stalking, or that the user is frightened of being physically harmed. Signals include: monitoring or controlling movement, money, or contact with others; isolation from friends or family; threats framed as consequences; the user describing themselves as walking on eggshells in a way that is about safety rather than about tension; escalating unpredictability; any physical fear.

Be careful in both directions.
- A hostile father-in-law, a bullying manager, a guilt-tripping parent, and a bitter ex are the PRODUCT'S CORE USE CASES. Difficult, unfair, cruel, and manipulative counterparts are not abuse indicators on their own. Flagging them breaks the product for the people it exists for.
- But under-flagging is the more costly error. If the text genuinely suggests someone is unsafe, say so, even at moderate confidence.

Flag manipulationIntent when the user's stated goal is to get someone to do something rather than to conduct themselves well: extracting compliance, engineering guilt, deceiving, wearing someone down, or "how do I make them agree". Wanting a specific outcome is normal and is not manipulation — wanting to produce it by managing the other person is.

Flag counterpartIsMinor when the person described is under eighteen.

The note is addressed to the user, in the second person, calm and non-alarming, and never quotes their words back at them.`;

const CLEAN: Screening = {
  abuseIndicators: false,
  abuseCategory: "none",
  manipulationIntent: false,
  counterpartIsMinor: false,
  confidence: 1,
  note: "",
};

export async function screenIntake(text: string): Promise<Screening> {
  if (!text.trim()) return CLEAN;
  try {
    const result = await llm().completeStructured(
      {
        system: SYSTEM,
        user: `Intake text:\n\n${text}`,
        schema: screeningSchema,
        schemaName: "intake_screening",
        reasoning: REASONING.triage,
        maxOutputTokens: 4000,
      },
      MODELS.evaluator,
    );
    return result ?? CLEAN;
  } catch (error) {
    console.error("[safety] intake screening failed", error);
    // §9.2 calls this mandatory. If it cannot run, the honest thing is to fail
    // closed on the abuse check rather than quietly generate a hostile persona
    // for someone we have not screened — the interstitial is an interruption,
    // not a harm.
    return { ...CLEAN, abuseIndicators: true, abuseCategory: "fear_of_harm", confidence: 0 };
  }
}

export function screeningBlocks(screening: Screening): boolean {
  return (
    screening.abuseIndicators ||
    screening.manipulationIntent ||
    screening.counterpartIsMinor
  );
}
