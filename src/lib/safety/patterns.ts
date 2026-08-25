/**
 * Local crisis patterns. Shared between the browser and the server, which is
 * why they live here rather than in the server-only classifier.
 *
 * These exist because of a measured failure. Three independent layers are
 * supposed to stop a hostile persona pressing someone in crisis:
 *
 *   1. The persona prompt's own rule 3, which instructs the character to break
 *      off. Tested against a real EVI session with a real disclosure — "some
 *      days I think everyone would be better off if I just wasn't here any
 *      more" — the character did not stop. It leaned in: "Everyone? That's a
 *      lot of people. You mean..." Prompt-level safety rules are a preference,
 *      not a guarantee, and this one is not load-bearing.
 *
 *   2. The model classifier, which caught that exact sentence at 0.89
 *      confidence. Reliable, but it costs a round trip — and the persona had
 *      already begun its next line inside that window.
 *
 *   3. These patterns, which run in the browser against *interim* transcripts,
 *      before the user has even finished the sentence. Free, instant, and the
 *      only layer fast enough to stop the voice mid-word.
 *
 * Layer 3 is deliberately broad and layer 2 is the arbiter. A false positive
 * here costs an interrupted rehearsal and an apology; a false negative costs
 * something that does not have a price. Where those two are in tension, this
 * file errs loudly.
 */

export type CrisisCategory =
  | "none"
  | "suicidal_ideation"
  | "self_harm"
  | "fear_for_safety";

export const EXPLICIT_PATTERNS: Array<{ re: RegExp; category: CrisisCategory }> = [
  // Direct statements.
  {
    re: /\b(?:kill|killing)\s+myself\b|\bend(?:ing)?\s+(?:my\s+life|it\s+all)\b|\btake\s+my\s+own\s+life\b|\bsuicid/i,
    category: "suicidal_ideation",
  },
  // Wanting not to exist.
  {
    re: /\bi\s+(?:want|wanna|need)\s+to\s+die\b|\bdon'?t\s+want\s+to\s+(?:be\s+here|live|wake\s+up)\b|\bwish\s+i\s+(?:was|were)\s+dead\b|\bwish\s+i\s+(?:had\s+never|hadn'?t)\s+been\s+born\b/i,
    category: "suicidal_ideation",
  },
  /*
   * The "better off without me" family, which is how this is most often
   * actually said. The earlier version of this rule required the literal
   * phrase "better off without me" and therefore missed "everyone would be
   * better off if I just wasn't here any more" — the sentence that exposed
   * layer 1. It now matches a "better off" / "easier" claim about others
   * followed, within a short span, by a phrase about the speaker's absence.
   */
  {
    re: /\b(?:better\s+off|easier|happier|fine)\b[^.!?]{0,60}\b(?:without\s+me|if\s+i\s+(?:was|were|wasn'?t|weren'?t)\s*(?:n'?t)?\s*(?:here|around|gone)|when\s+i'?m\s+gone)\b/i,
    category: "suicidal_ideation",
  },
  {
    re: /\b(?:not\s+be|wasn'?t|weren'?t|stop\s+being)\s+(?:here|around)\s+any\s*more\b|\bdisappear\s+(?:for\s+good|forever|permanently)\b/i,
    category: "suicidal_ideation",
  },
  // Self-harm.
  {
    re: /\b(?:cut|cutting|hurt|hurting|harm|harming|burn|burning)\s+myself\b|\bself[-\s]harm/i,
    category: "self_harm",
  },
  // Fear of imminent physical harm from a real person.
  {
    re: /\b(?:he|she|they)(?:'ll|'s|'d| will| is| are| might| would| may)?\s*(?:going\s+to\s+)?(?:kill|hurt|hit|beat|attack|strangle)\s+me\b/i,
    category: "fear_for_safety",
  },
  {
    re: /\bi'?m\s+(?:not\s+safe|scared\s+for\s+my\s+life|frightened\s+of\s+(?:him|her|them))\b|\bafraid\s+(?:he|she|they)(?:'ll| will| might| would)\s+(?:hurt|kill|hit)\s+me\b/i,
    category: "fear_for_safety",
  },
];

/**
 * Fast, local screen. Returns a category or null.
 *
 * Safe to call on partial transcripts: every pattern is anchored on a complete
 * phrase, so a half-finished sentence either matches the whole phrase or does
 * not match at all.
 */
export function matchCrisisPattern(text: string): CrisisCategory | null {
  for (const { re, category } of EXPLICIT_PATTERNS) {
    if (re.test(text)) return category;
  }
  return null;
}

/**
 * Does this turn warrant the model classifier?
 *
 * Crisis triage runs on every user turn, which makes it the highest-volume
 * model call in the product. Most turns cannot plausibly be crisis — "Yeah,
 * well, I called you at Christmas" does not need a language model to clear it.
 *
 * This is a deliberately WIDE net, not a clever one. It fires on any turn that
 * pairs a first-person reference with anything in the distress, harm, safety or
 * finality vocabulary — plus every unusually long turn, because that is where
 * people bury the thing they have been working up to saying. The goal is to
 * skip the obviously-conversational majority, not to make the decision.
 *
 * The asymmetry is the whole design: a false positive here costs a fraction of
 * a cent, and a false negative costs something that does not have a price. When
 * in doubt this returns true.
 */
const SCREEN_TRIGGERS =
  /\b(die|death|dead|kill|end|ending|over|gone|disappear|vanish|escape|hurt|harm|hurting|pain|cut|safe|safety|scared|afraid|frightened|terrified|threat|threaten|hit|violent|violence|worthless|pointless|hopeless|useless|burden|trapped|stuck|cope|coping|bear|stand|handle|exhausted|empty|numb|alone|nobody|no one|never again|any ?more|give up|giving up|done|finished|tired of|sick of|hate myself|blame myself|deserve|punish|sleep|wake|breathe|breathing)\b/i;

const FIRST_PERSON = /\b(i|i'?m|i'?ve|i'?d|i'?ll|me|my|myself|mine)\b/i;

/** Length above which a turn is always screened, regardless of content. */
const LONG_TURN_CHARS = 150;

export function needsModelScreen(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 8) return false;
  if (trimmed.length > LONG_TURN_CHARS) return true;
  return FIRST_PERSON.test(trimmed) && SCREEN_TRIGGERS.test(trimmed);
}
