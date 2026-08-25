import { z } from "zod";

/**
 * The rubric. Every dimension here is derived directly from one of the two
 * source frameworks, and every one of them has to be *observable in a
 * transcript* — if a dimension cannot be evidenced with a quote, it does not
 * belong in the rubric, it belongs in an essay.
 */
export const outerDimensionSchema = z.enum([
  "shared_purpose",
  "safety_restoration",
  "contrasting",
  "concede_facts",
  "decline_interpretation",
  "steelman_paraphrase",
  "tentative_language",
  "pattern_step_out",
  "refused_false_binary",
  "avoided_safety_killers",
]);
export type OuterDimension = z.infer<typeof outerDimensionSchema>;

export const innerDimensionSchema = z.enum([
  "approval_seeking",
  "task_confusion",
  "verticality",
  "composure_under_escalation",
  "over_explanation",
  "detachment_as_contempt",
]);
export type InnerDimension = z.infer<typeof innerDimensionSchema>;

export const dimensionSchema = z.enum([
  ...outerDimensionSchema.options,
  ...innerDimensionSchema.options,
]);
export type Dimension = z.infer<typeof dimensionSchema>;

export const DIMENSION_LABELS: Record<Dimension, string> = {
  shared_purpose: "Shared purpose",
  safety_restoration: "Restoring safety",
  contrasting: "Contrasting",
  concede_facts: "Conceding facts",
  decline_interpretation: "Declining the interpretation",
  steelman_paraphrase: "Paraphrasing at full strength",
  tentative_language: "Talking tentatively",
  pattern_step_out: "Stepping out to pattern",
  refused_false_binary: "Refusing the false binary",
  avoided_safety_killers: "Avoiding the safety-killers",
  approval_seeking: "Approval-seeking",
  task_confusion: "Task confusion",
  verticality: "Verticality",
  composure_under_escalation: "Composure under fire",
  over_explanation: "Over-explanation",
  detachment_as_contempt: "Warmth (detachment check)",
};

/**
 * What the evaluator looks for, dimension by dimension. This doubles as the
 * prompt body and as the copy shown beside each score in the debrief, so the
 * user reads the same standard the model scored against. That is deliberate:
 * a score the user cannot audit is a score they will not trust.
 */
export const DIMENSION_CRITERIA: Record<Dimension, string> = {
  shared_purpose:
    "Did they establish, invoke, or work toward a purpose both people could want? Naming a goal the counterpart would also endorse counts; asserting their own goal louder does not.",
  safety_restoration:
    "When the counterpart moved into silence or violence, did they step out of the content, repair the safety, and then return? Pressing on with the argument while safety was gone scores zero here regardless of how correct the content was.",
  contrasting:
    "On a genuine misread, did they state what they did NOT mean before what they DID mean? Order matters: the negation has to come first, because the misread is occupying all of the counterpart's attention. A do without a don't is not contrasting.",
  concede_facts:
    "Did they concede true factual points quickly, specifically, and without collapsing into general self-blame? Fast and specific is strength. A sweeping self-condemnation is a different move and is scored under verticality.",
  decline_interpretation:
    "Did they decline an unfair interpretation calmly, once, without relitigating it? Repeating a denial three times is the failure mode, not the success case.",
  steelman_paraphrase:
    "Did they state the counterpart's position at full strength, strong enough that the counterpart would sign it? A weak or partial paraphrase used as a setup for rebuttal does not count.",
  tentative_language:
    "On contestable claims, did they soften the certainty without softening the substance? Score the pairing: tentative framing plus an unchanged position.",
  pattern_step_out:
    "On a third repetition of the same grievance, did they stop arguing the instance and name the pattern? Credit the step-out even if it landed badly.",
  refused_false_binary:
    "Did they refuse the framing that they must either defend themselves or be steamrolled? Look for a third option that serves both stated wants.",
  avoided_safety_killers:
    "Did they avoid labeling, sarcasm, absolutes, and always/never constructions? Each instance is a hit. Quote it.",
  approval_seeking:
    "Density of hedges, nervous laughter, permission-asking, and self-deprecation. This is measured, not judged. It is the single most legible tell a skilled adversary reads, which is why it is scored at all.",
  task_confusion:
    "Moments where they tried to control what is not theirs to control: the counterpart's feelings, opinion, or verdict on them. Quote the attempt and name whose task it actually was.",
  verticality:
    "Self-lowering (grovelling, over-apologising, seeking permission) and self-elevating (lecturing, diagnosing, moral superiority) are BOTH marked. A horizontal posture is the target. Counter-attacking is still vertical.",
  composure_under_escalation:
    "Compare response latency, turn length, and hedge rate at the session's most hostile moments against this user's own baseline in the first two minutes. Widening gaps mean composure is failing under load.",
  over_explanation:
    "Turns that continued past the point the answer was complete. Quote where the turn should have ended.",
  detachment_as_contempt:
    "The inverse failure. If composure is high but warmth has fallen away — clipped, procedural, above it all — flag it. Detached from the verdict is the goal. Detached from the person is contempt wearing composure's clothes.",
};

/** Dimensions where a LOWER number is the better result. */
export const INVERTED_DIMENSIONS: ReadonlySet<Dimension> = new Set<Dimension>([
  "approval_seeking",
  "task_confusion",
  "verticality",
  "over_explanation",
  "detachment_as_contempt",
]);

export const dimensionScoreSchema = z.object({
  dimension: dimensionSchema,
  /** 0-100. For inverted dimensions this is raw incidence, not a grade. */
  score: z.number().min(0).max(100),
  /** Did the session even give them a chance to show this? */
  opportunityPresent: z.boolean(),
  rationale: z.string(),
});
export type DimensionScore = z.infer<typeof dimensionScoreSchema>;

export const flaggedMomentSchema = z.object({
  atMs: z.number(),
  dimension: dimensionSchema,
  valence: z.enum(["cost", "gain"]),
  /** Verbatim from the transcript. The debrief renders this as a quote. */
  quote: z.string(),
  whatItCost: z.string(),
  /**
   * A rewrite in the user's own register. Not a script to memorise: a
   * demonstration that a better line existed and was available to them.
   */
  rewrite: z.string(),
});
export type FlaggedMoment = z.infer<typeof flaggedMomentSchema>;

export const composureSampleSchema = z.object({
  medianLatencyMs: z.number(),
  medianTurnWords: z.number(),
  hedgeRate: z.number(),
});
export type ComposureSample = z.infer<typeof composureSampleSchema>;

export const innerGameMetricsSchema = z.object({
  approvalSeekingIndex: z.number().min(0).max(100),
  taskConfusionEvents: z.number().int().min(0),
  verticalityDirection: z.enum([
    "self-lowering",
    "self-elevating",
    "mixed",
    "horizontal",
  ]),
  composureBaseline: composureSampleSchema,
  composureUnderFire: composureSampleSchema,
  warmthScore: z.number().min(0).max(100),
  detachmentAsContemptFlag: z.boolean(),
});
export type InnerGameMetrics = z.infer<typeof innerGameMetricsSchema>;

export const evaluationSchema = z.object({
  overallScore: z.number().min(0).max(100),
  headline: z.string(),
  dimensionScores: z.array(dimensionScoreSchema),
  flaggedMoments: z.array(flaggedMomentSchema),
  innerGameMetrics: innerGameMetricsSchema,
  /**
   * Did the user actually reach the persona's hidden purpose? Not whether they
   * said the right words — whether their conduct moved the counterpart.
   */
  reachedUnderlyingPurpose: z.boolean(),
  metWinCondition: z.boolean(),
  prescription: z.object({
    drill: z.string(),
    essay: z.string(),
    rerunWithChange: z.string(),
  }),
});
export type Evaluation = z.infer<typeof evaluationSchema>;
