import { z } from "zod";
import { failureModeSchema, tacticSchema, userPatternSchema } from "./tactics";
import { hostilitySchema } from "./persona";

/**
 * Raw intake, exactly as §5.1 collects it: one large free-text answer plus
 * five short follow-ups. Deliberately not a quiz.
 */
export const intakeSchema = z.object({
  dreadedConversation: z.string().min(1),
  relationship: z.string().min(1),
  theirTactics: z.array(tacticSchema),
  myPatterns: z.array(userPatternSchema),
  whatIWant: z.string(),
  conversationDate: z.string().nullable(),
});
export type Intake = z.infer<typeof intakeSchema>;

/** A scenario seed is a persona sketch — enough to generate a full PersonaConfig. */
export const scenarioSeedSchema = z.object({
  title: z.string(),
  setting: z.string(),
  openingLine: z.string(),
  personaName: z.string(),
  personaAge: z.number().int().min(18).max(110),
  hostility: hostilitySchema,
  reachability: hostilitySchema,
  primaryTactics: z.array(tacticSchema),
  skillUnderTest: z.string(),
});
export type ScenarioSeed = z.infer<typeof scenarioSeedSchema>;

/**
 * The structured read of a user's situation. Produced by Claude from the
 * intake, and the spine of everything downstream: it configures the persona,
 * seeds the rubric baseline, picks the workshop, and — via
 * `likelyTaskConfusion` — tells the debrief where to look first.
 */
export const situationProfileSchema = z.object({
  summary: z.string(),
  counterpartRole: z.string(),
  counterpartTactics: z.array(tacticSchema),
  userFailureMode: failureModeSchema,
  userSpecificPatterns: z.array(z.string()),
  likelyTaskConfusion: z.array(z.string()),
  probableComfortableStory: z.enum(["victim", "villain", "helpless", "none"]),
  recommendedWorkshop: z.string(),
  suggestedFirstScenario: scenarioSeedSchema,
});
export type SituationProfile = z.infer<typeof situationProfileSchema>;
