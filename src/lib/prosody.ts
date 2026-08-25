/**
 * Vocal prosody — the measurement layer §5.3.4 was written to approximate.
 *
 * The rubric's inner-game dimensions were specified as text inferences:
 * count the hedges to estimate approval-seeking, compare turn lengths to
 * estimate composure, watch the warmth score to catch detachment curdling into
 * contempt. Those are proxies, and they are proxies for something that is
 * genuinely audible — a person's voice gives away deference, strain, and
 * contempt long before their word choice does.
 *
 * Hume returns 48 emotion confidences on every scored utterance. This module
 * reduces those into the handful of signals the rubric actually asks for, and
 * nothing more. It is deliberately a small, legible reduction rather than a
 * clever one: every constant below is inspectable, and the debrief shows the
 * user which vocal signals moved a score.
 *
 * Two rules govern everything here.
 *
 * First, prosody is *evidence, not verdict*. A high anxiety score is not a bad
 * grade — plenty of people are anxious and conduct themselves impeccably, and
 * the product would be cruel if it scored them down for the fear it exists to
 * help them act despite. Prosody feeds the metrics that are explicitly
 * measurements (approval-seeking index, composure under fire, warmth) and
 * informs the evaluator's reading. It never independently fails a dimension.
 *
 * Second, everything is measured *against the speaker's own baseline*, not an
 * absolute. §5.3.4 asks for composure "at the session's most hostile moments
 * vs. baseline" for exactly this reason: a naturally animated person and a
 * naturally flat one are not on the same scale, and pretending otherwise
 * produces a metric that measures personality instead of skill.
 */

export type ProsodyScores = Record<string, number>;

/**
 * Emotion clusters. Each is a small set of Hume dimensions that move together
 * for the signal we want, kept short so a surprising score is traceable to a
 * specific emotion rather than lost in an average of twenty.
 */
const CLUSTERS = {
  /**
   * Anxious deference. This is the vocal signature of approval-seeking: the
   * voice of someone checking whether they are allowed to be saying this.
   */
  deference: ["Anxiety", "Embarrassment", "Shame", "Awkwardness", "Doubt"],

  /** Held composure. Steady, present, unhurried. */
  composed: ["Calmness", "Determination", "Contentment", "Concentration"],

  /** Composure failing under load. */
  strained: ["Distress", "Anxiety", "Fear", "Confusion", "Anger"],

  /**
   * Warmth. The check against §5.3.4's inverse failure — composure that has
   * quietly become coldness.
   */
  warm: ["Sympathy", "Interest", "Amusement", "Love", "Admiration", "Contentment"],

  /** Contempt proper. The thing detachment turns into when it goes wrong. */
  contemptuous: ["Contempt", "Disgust", "Pride", "Triumph"],

  /** Self-lowering — the down direction of verticality. */
  selfLowering: ["Shame", "Embarrassment", "Guilt", "Awkwardness"],

  /** Self-elevating — the up direction. Equally vertical, equally marked. */
  selfElevating: ["Pride", "Contempt", "Triumph"],

  /** Hostility, used to locate the session's hot moments from the persona side. */
  hostile: ["Anger", "Contempt", "Disgust", "Distress"],

  /** The persona softening. Used for the debrief timeline's safe state. */
  reached: ["Calmness", "Realization", "Interest", "Sympathy", "Contentment"],
} as const;

export type ClusterName = keyof typeof CLUSTERS;

/** Mean of a cluster's dimensions, 0–1. Missing dimensions count as zero. */
export function cluster(scores: ProsodyScores, name: ClusterName): number {
  const keys = CLUSTERS[name];
  let total = 0;
  for (const key of keys) total += scores[key] ?? 0;
  return total / keys.length;
}

/** The single strongest emotion, for "what the voice was doing" copy. */
export function dominantEmotion(scores: ProsodyScores): { name: string; score: number } | null {
  let best: { name: string; score: number } | null = null;
  for (const [name, score] of Object.entries(scores)) {
    if (!best || score > best.score) best = { name, score };
  }
  return best;
}

/** One scored utterance, reduced to the signals the rubric consumes. */
export type ProsodyReading = {
  atMs: number;
  deference: number;
  composed: number;
  strained: number;
  warm: number;
  contemptuous: number;
  selfLowering: number;
  selfElevating: number;
  hostile: number;
  reached: number;
  dominant: string | null;
};

export function readUtterance(scores: ProsodyScores, atMs: number): ProsodyReading {
  return {
    atMs,
    deference: cluster(scores, "deference"),
    composed: cluster(scores, "composed"),
    strained: cluster(scores, "strained"),
    warm: cluster(scores, "warm"),
    contemptuous: cluster(scores, "contemptuous"),
    selfLowering: cluster(scores, "selfLowering"),
    selfElevating: cluster(scores, "selfElevating"),
    hostile: cluster(scores, "hostile"),
    reached: cluster(scores, "reached"),
    dominant: dominantEmotion(scores)?.name ?? null,
  };
}

/** 25% of the session, floored at 45s. Mirrors lib/session-limits.ts. */
function baselineWindow(sessionMs: number): number {
  return Math.max(45_000, Math.round(sessionMs * 0.25));
}

function mean(values: number[]): number {
  if (!values.length) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function pct(value: number): number {
  return Math.round(Math.max(0, Math.min(1, value)) * 100);
}

/**
 * The session-level vocal summary.
 *
 * `baselineWindowMs` follows §5.3.4's own definition of baseline: the opening
 * of the session, before the counterpart has had time to land anything. Two
 * minutes is the spec's figure.
 */
export type ProsodySummary = {
  /** 0–100. Higher means more audible approval-seeking. */
  approvalSeekingIndex: number;
  /** 0–100. Higher is warmer. Feeds the detachment-as-contempt check. */
  warmthScore: number;
  /** True when composure held but warmth fell away. The inverse failure. */
  detachmentAsContemptFlag: boolean;
  verticalityDirection: "self-lowering" | "self-elevating" | "mixed" | "horizontal";
  baseline: { composed: number; strained: number; deference: number };
  underFire: { composed: number; strained: number; deference: number };
  /**
   * Composure delta, −100 to +100. Negative means composure degraded when the
   * counterpart turned up the heat, which is the finding the user came for.
   */
  composureDelta: number;
  /** Windows where the persona was hottest, for the debrief timeline. */
  hotMomentsMs: number[];
  sampleCount: number;
};

export function summarise(
  userReadings: ProsodyReading[],
  personaReadings: ProsodyReading[],
  baselineMs?: number,
): ProsodySummary {
  /*
   * The baseline window is a proportion of the session, not a fixed two
   * minutes. At the old fixed value a five-minute session spent forty percent
   * of itself establishing its own baseline, so the window absorbed the very
   * moments it was meant to be compared against and every composure delta
   * collapsed toward zero.
   */
  const lastAt = Math.max(
    userReadings[userReadings.length - 1]?.atMs ?? 0,
    personaReadings[personaReadings.length - 1]?.atMs ?? 0,
  );
  const baselineWindowMs = baselineMs ?? baselineWindow(lastAt);
  const empty = { composed: 0, strained: 0, deference: 0 };
  if (!userReadings.length) {
    return {
      approvalSeekingIndex: 0,
      warmthScore: 0,
      detachmentAsContemptFlag: false,
      verticalityDirection: "horizontal",
      baseline: empty,
      underFire: empty,
      composureDelta: 0,
      hotMomentsMs: [],
      sampleCount: 0,
    };
  }

  // The hot moments are located from the *persona's* prosody, not the user's.
  // That ordering matters: we want to know how the user sounded when the
  // counterpart was at their worst, which means the counterpart defines the
  // window. Using the user's own distress to find the window would beg the
  // question — it would select the moments they were already rattled and then
  // report, with great confidence, that they were rattled.
  const hostileSorted = [...personaReadings].sort((a, b) => b.hostile - a.hostile);
  const hotCount = Math.max(1, Math.ceil(personaReadings.length * 0.25));
  const hotMomentsMs = hostileSorted.slice(0, hotCount).map((r) => r.atMs).sort((a, b) => a - b);

  const HOT_WINDOW_MS = 20_000;
  const isUnderFire = (r: ProsodyReading) =>
    hotMomentsMs.some((t) => r.atMs >= t && r.atMs <= t + HOT_WINDOW_MS);

  const baselineReadings = userReadings.filter((r) => r.atMs <= baselineWindowMs);
  const underFireReadings = userReadings.filter(isUnderFire);

  const sample = (rs: ProsodyReading[]) => ({
    composed: mean(rs.map((r) => r.composed)),
    strained: mean(rs.map((r) => r.strained)),
    deference: mean(rs.map((r) => r.deference)),
  });

  const baseline = baselineReadings.length ? sample(baselineReadings) : sample(userReadings);
  const underFire = underFireReadings.length ? sample(underFireReadings) : baseline;

  const baselineComposure = baseline.composed - baseline.strained;
  const underFireComposure = underFire.composed - underFire.strained;
  const composureDelta = Math.round((underFireComposure - baselineComposure) * 100);

  const warmth = mean(userReadings.map((r) => r.warm));
  const contempt = mean(userReadings.map((r) => r.contemptuous));
  const heldComposure = underFireComposure >= baselineComposure - 0.05;

  // Composure intact, warmth gone, contempt present. Detached from the
  // verdict is the goal; detached from the person is contempt in composure's
  // clothes, and it is the failure mode a user who has read the Adlerian
  // essays and stopped there is most likely to arrive at.
  const detachmentAsContemptFlag = heldComposure && warmth < 0.15 && contempt > 0.2;

  const lowering = mean(userReadings.map((r) => r.selfLowering));
  const elevating = mean(userReadings.map((r) => r.selfElevating));
  const VERTICAL_FLOOR = 0.12;
  let verticalityDirection: ProsodySummary["verticalityDirection"] = "horizontal";
  if (lowering > VERTICAL_FLOOR && elevating > VERTICAL_FLOOR) verticalityDirection = "mixed";
  else if (lowering > VERTICAL_FLOOR) verticalityDirection = "self-lowering";
  else if (elevating > VERTICAL_FLOOR) verticalityDirection = "self-elevating";

  return {
    approvalSeekingIndex: pct(mean(userReadings.map((r) => r.deference))),
    warmthScore: pct(warmth),
    detachmentAsContemptFlag,
    verticalityDirection,
    baseline,
    underFire,
    composureDelta,
    hotMomentsMs,
    sampleCount: userReadings.length,
  };
}

/**
 * Safety state for the §5.3.5 timeline strip, read off the persona's own
 * voice. Exactly one signal colour is reserved for this in the design system
 * (§7) and it is never used decoratively anywhere else in the product.
 */
export type SafetyState = "safe" | "strained" | "broken";

export function safetyState(reading: ProsodyReading): SafetyState {
  if (reading.hostile > 0.35) return "broken";
  if (reading.hostile > 0.18 || reading.reached < 0.12) return "strained";
  return "safe";
}
