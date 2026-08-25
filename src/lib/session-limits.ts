/**
 * How long a session runs, and why.
 *
 * Five minutes is the default, and it is a product decision before it is a
 * cost one.
 *
 * The case for it: being attacked by someone who will not be fair is
 * genuinely tiring, and the people using this are already dreading the real
 * version. Five minutes buys roughly ten to fourteen exchanges, which is
 * enough for the rubric to see conduct under pressure. Beyond that the
 * marginal exchange teaches less than a second session would, and §9.6 already
 * limits how many of those you can stack. Shorter sessions mean more of them,
 * and repetition is what actually moves composure.
 *
 * The case against, which is real and is why the ceiling is configurable:
 * three rubric dimensions need runway. `pattern_step_out` scores whether the
 * user stopped arguing the instance on the *third* repetition of a grievance —
 * the grievance has to come round three times first. `composure_under_escalation`
 * compares a baseline against the counterpart's hottest moments, so it needs
 * both to exist. And a low-reachability counterpart is written to barely move,
 * which takes time to demonstrate.
 *
 * So: five by default, with longer available where a scenario is specifically
 * built to demand one of those.
 */
export const SESSION_LIMITS = {
  /** Applied to every persona unless a scenario explicitly asks for more. */
  defaultMinutes: Number(process.env.SESSION_DEFAULT_MINUTES ?? 5),
  /** Hard ceiling. Nothing runs longer than this. */
  maxMinutes: Number(process.env.SESSION_MAX_MINUTES ?? 10),
  /** Below this a session is too short to score meaningfully. */
  minMinutes: 3,
} as const;

/**
 * Clamp a persona's requested timebox.
 *
 * Generated personas pick their own, and left alone they drift toward the top
 * of whatever range the prompt allows — models are not good judges of how long
 * a person wants to be shouted at.
 */
export function resolveTimebox(requestedMinutes: number): number {
  if (!Number.isFinite(requestedMinutes) || requestedMinutes <= 0) {
    return SESSION_LIMITS.defaultMinutes;
  }
  return Math.min(
    SESSION_LIMITS.maxMinutes,
    Math.max(SESSION_LIMITS.minMinutes, Math.round(requestedMinutes)),
  );
}

/**
 * The window treated as the user's composure baseline.
 *
 * This was a fixed two minutes, which was fine for the eight- and ten-minute
 * sessions the personas originally asked for and quietly wrong at five: two
 * minutes is forty percent of the session, so the "baseline" absorbed the
 * moments it was supposed to be compared against and the composure delta
 * flattened toward zero. Proportional keeps the comparison meaningful at any
 * length.
 */
export function baselineWindowMs(sessionMs: number): number {
  const PROPORTION = 0.25;
  const FLOOR_MS = 45_000;
  return Math.max(FLOOR_MS, Math.round(sessionMs * PROPORTION));
}

/** $0.072/min on Hume EVI, which dominates per-session cost. */
export const HUME_COST_PER_MINUTE = 0.072;

export function estimateVoiceCost(minutes: number): number {
  return minutes * HUME_COST_PER_MINUTE;
}
