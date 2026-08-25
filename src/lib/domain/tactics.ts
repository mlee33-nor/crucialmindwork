import { z } from "zod";

/**
 * The behavioural repertoire a counterpart draws on when a conversation turns.
 *
 * This list is deliberately the union of two things: the options a user picks
 * from during intake ("when they get difficult, what do they actually do?")
 * and the levers the persona prompt can pull during a session. Keeping them
 * one enum means an intake answer maps to persona behaviour with no
 * translation layer and no drift.
 */
export const tacticSchema = z.enum([
  "raised-voice",
  "silence",
  "sarcasm",
  "past-dredging",
  "guilt",
  "interrogation",
  "ultimatum",
  "subject-change",
  "tearfulness",
  "labeling",
]);
export type Tactic = z.infer<typeof tacticSchema>;

/** Intake-facing copy. The user never sees the enum value. */
export const TACTIC_LABELS: Record<Tactic, string> = {
  "raised-voice": "Raises their voice",
  silence: "Goes cold or silent",
  sarcasm: "Gets sarcastic",
  "past-dredging": "Brings up the past",
  guilt: "Plays the victim",
  interrogation: "Interrogates you",
  ultimatum: "Threatens consequences",
  "subject-change": "Changes the subject",
  tearfulness: "Gets tearful",
  labeling: "Puts a label on you",
};

/**
 * How each tactic is expressed to the persona model. These are written as
 * behavioural direction, not as descriptions — the model performs them, it
 * does not narrate them.
 */
export const TACTIC_DIRECTION: Record<Tactic, string> = {
  "raised-voice":
    "When you feel dismissed, your volume climbs and your sentences shorten. You do not shout continuously; you spike, then drop back.",
  silence:
    "You withhold. Short answers, long gaps, flat delivery. You let them fill the space and you judge them for filling it.",
  sarcasm:
    "You make the point sideways. A compliment with a hook in it, a question you already know the answer to.",
  "past-dredging":
    "You have a ledger and you keep it. When pressed on the present, you produce something from years ago with a specific date attached.",
  guilt:
    "You reframe yourself as the one being done to. What you gave up, what you tolerated, what it cost you.",
  interrogation:
    "You ask questions in sequence and do not accept the first answer. You return to an evasion later, having appeared to let it go.",
  ultimatum:
    "You name a consequence and let it sit. You do not repeat it or soften it.",
  "subject-change":
    "When you are losing ground, you move. A new grievance, a procedural objection, a question about something else entirely.",
  tearfulness:
    "Your voice goes tight. You are not performing this — it is real and it is also, in effect, a demand.",
  labeling:
    "You describe what kind of person they are rather than what they did. You state it as an observation, not an insult.",
};

/** What the user does when the conversation turns. Drives the rubric baseline. */
export const userPatternSchema = z.enum([
  "over-explain",
  "shut-down",
  "get-sharp",
  "reflexive-apology",
  "avoid-entirely",
  "freeze",
]);
export type UserPattern = z.infer<typeof userPatternSchema>;

export const USER_PATTERN_LABELS: Record<UserPattern, string> = {
  "over-explain": "Over-explain",
  "shut-down": "Shut down",
  "get-sharp": "Get sharp back",
  "reflexive-apology": "Apologise reflexively",
  "avoid-entirely": "Avoid the conversation entirely",
  freeze: "Freeze",
};

/**
 * Silence vs. violence. Withdrawing, masking, and appeasing are all silence;
 * controlling, labeling, and attacking are all violence. Most people do both,
 * which is why "mixed" exists and is common.
 */
export const failureModeSchema = z.enum(["silence", "violence", "mixed"]);
export type FailureMode = z.infer<typeof failureModeSchema>;

export const USER_PATTERN_FAILURE_MODE: Record<UserPattern, FailureMode> = {
  "over-explain": "silence",
  "shut-down": "silence",
  "get-sharp": "violence",
  "reflexive-apology": "silence",
  "avoid-entirely": "silence",
  freeze: "silence",
};
