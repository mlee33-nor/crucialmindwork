/**
 * Safety copy that both the server and the browser need. Kept out of
 * crisis.ts, which is server-only because it holds the classifier.
 */

/**
 * What the product says when it stands the persona down (§9.4).
 *
 * Not a hostile line and not a therapeutic one — a plain break in the fiction.
 * §9.9 requires a clear boundary marker at the end of every session; this is
 * that marker arriving early. It is spoken through the same voice the persona
 * was using, because that is the only voice in the session, so the words carry
 * the whole job of making the handover audible.
 */
export const STAND_DOWN_LINE =
  "I'm going to stop the exercise here. This is Level Ground speaking, not the character. I'm stepping out of it because of something you just said, and I'd rather stop than keep pushing.";

/** §9.1 — persistent, non-dismissable framing. Never softened. */
export const NOT_THERAPY_NOTICE =
  "Communication skills training, not mental-health treatment.";

/** §9.9 — the boundary markers that open and close every session. */
export const SESSION_OPEN_MARKER =
  "This is a simulation. The voice you are about to hear is an AI playing a character.";
export const SESSION_CLOSE_MARKER =
  "End of simulation. That was an AI, and it is finished now.";
