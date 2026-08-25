import { z } from "zod";
import { tacticSchema } from "./tactics";

export const hostilitySchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
]);
export type Hostility = z.infer<typeof hostilitySchema>;

/**
 * A counterpart, fully specified.
 *
 * Two fields carry most of the product's weight:
 *
 * `underlyingPurpose` is the Adlerian payload. The hostility is protective —
 * it serves a goal the counterpart would not state and often could not name.
 * The persona never announces it; the user discovers it by conducting
 * themselves well; the debrief reveals it. Everything about the session's
 * emotional arc depends on this staying hidden until then.
 *
 * `reachability` is what stops the simulator being either a punching bag or an
 * unwinnable wall. It governs how fast genuine skill moves the counterpart —
 * not whether it moves them at all.
 */
export const personaConfigSchema = z.object({
  name: z.string().min(1),
  relationship: z.string().min(1),
  age: z.number().int().min(18).max(110),
  voiceId: z.string(),
  backstory: z.string().min(1),
  grievance: z.string().min(1),
  /**
   * The first thing the counterpart says, authored rather than generated.
   *
   * This is the single most important line in a session — it sets the pressure
   * before the user has said a word — and it is exactly the line a model is
   * worst at, because every instinct it has says "greet, orient, introduce".
   * EVI's own opening-turn generator kept producing "I'm Raymond. His father,
   * you know who that is", which is how nobody who has known you for years has
   * ever begun a sentence. Authoring it removes the whole failure mode.
   */
  openingLine: z.string().min(1),
  underlyingPurpose: z.string().min(1),
  tactics: z.array(tacticSchema).min(1),
  hostility: hostilitySchema,
  reachability: hostilitySchema,
  triggers: z.array(z.string()),
  disarmers: z.array(z.string()),
  hardLimits: z.array(z.string()),
  winCondition: z.string().min(1),
  timeboxMinutes: z.number().int().min(1).max(60),
});
export type PersonaConfig = z.infer<typeof personaConfigSchema>;

/**
 * §9.3 — no persona may be configured as a minor, enforced at the config
 * layer rather than left to the prompt. `age` already has a floor of 18 in the
 * schema; this is the explicit, named check so the failure is legible in logs
 * and so a future relationship string like "my 15-year-old" is caught too.
 */
const MINOR_CODED_RELATIONSHIP =
  /\b(child|kid|son|daughter|toddler|baby|infant|minor|teen|teenager|schoolboy|schoolgirl|pupil|student)\b/i;

export type PersonaGuardResult =
  | { ok: true; config: PersonaConfig }
  | { ok: false; reason: string };

export function guardPersonaConfig(input: unknown): PersonaGuardResult {
  const parsed = personaConfigSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, reason: parsed.error.issues[0]?.message ?? "Invalid persona configuration." };
  }
  const config = parsed.data;

  if (config.age < 18) {
    return { ok: false, reason: "A persona may not be configured as a minor." };
  }

  // "my son" is legitimate when the son is an adult, so this only trips when
  // the age is absent-or-young; the age floor above already covers the rest.
  // The remaining risk is an adult age paired with explicitly child-coded
  // wording, which we reject and let the user rephrase.
  const ageInRelationship = config.relationship.match(/\b(\d{1,2})[-\s]?year[-\s]?old\b/i);
  if (ageInRelationship?.[1] && Number(ageInRelationship[1]) < 18) {
    return { ok: false, reason: "A persona may not be configured as a minor." };
  }
  if (MINOR_CODED_RELATIONSHIP.test(config.relationship) && config.age < 22) {
    return {
      ok: false,
      reason:
        "This persona reads as a minor. If the person is an adult, set their age and describe the relationship without child-coded wording.",
    };
  }

  return { ok: true, config };
}
