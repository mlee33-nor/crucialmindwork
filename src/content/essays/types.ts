import type { Dimension } from "@/lib/domain";

/**
 * §5.2 — the library.
 *
 * Every essay is original writing. §2 is unambiguous: ideas, frameworks and
 * methods are not copyrightable, the authors' prose is, and none of it appears
 * here. The proprietary acronyms are renamed throughout — the Listening
 * Ladder, Purpose Finding, the Honest Path, the False Binary, Comfortable
 * Stories — and used consistently. No product, feature or module in this
 * codebase is named after either source book, and there is no claim of
 * affiliation anywhere.
 *
 * Structure is fixed because it is what makes an essay usable rather than
 * merely readable: a pull-quote worth carrying into the room, two or three
 * exchanges showing the thing happening in live dialogue, an honest account of
 * how it fails when misapplied, and a one-click route into practising it.
 */

/**
 * Who the counterpart is — and therefore which surface form is correct.
 *
 * The moves in this library are register-independent; the wording is not. A
 * refusal with no redress is intimacy at `partner` and contempt at
 * `partners-father`, because the weight of a face-threatening act rises with
 * social distance and with the other person's power over you. Writing an
 * exchange without stating who is across the table means writing one whose
 * wording cannot be judged. See docs/REGISTER.md.
 */
export type Register =
  /** High distance, high power, permanent, no exit. Negative politeness. */
  | "partners-father"
  /** High power, high distance, professional. Deference expressed as brevity. */
  | "skip-level"
  /** No distance, contested power, no exit. Directness is the respect. */
  | "parent"
  /**
   * No distance, equal power, shared history, permanent. The register with the
   * longest memory and the least deference — and the one most conversations
   * about an ageing parent actually happen in.
   */
  | "sibling"
  /** Equal power, high imposition. Explicit and documented; ambiguity is the risk. */
  | "business-partner"
  /** No distance, equal power. Gottman, not Crucial Conversations. */
  | "partner"
  /** Low distance, no power, no stake in the outcome. The rehearsal register. */
  | "friend";

/**
 * Shown on every exchange. The reader needs to know who is across the table
 * before the wording means anything — the same refusal is warmth from one
 * chair and contempt from another.
 */
export const REGISTER_LABELS: Record<Register, string> = {
  "partners-father": "Your partner's father",
  "skip-level": "Two levels above you",
  parent: "Your mother",
  sibling: "Your sister",
  "business-partner": "Your business partner",
  partner: "Your partner",
  friend: "A friend",
};

export type Exchange = {
  /** Who speaks, and one line of setup. */
  setting: string;
  /** Who the counterpart is. Governs how much hedging, warmth and disclosure belong. */
  register: Register;
  lines: Array<{ speaker: "them" | "you"; text: string }>;
  /** What just happened, and why it worked or did not. */
  note: string;
};

export type Essay = {
  slug: string;
  title: string;
  section: "foundations" | "tactics";
  /** One line, shown in the library index. */
  standfirst: string;
  /** The takeaway, rendered as a pull-quote. */
  pullQuote: string;
  /** Markdown-ish body: paragraphs, "## " headings, "> " blockquotes. */
  body: string;
  /** "In the room" — the concept in live dialogue. */
  inTheRoom: Exchange[];
  /** "The failure mode" — how this goes wrong when misapplied. */
  failureMode: string;
  /** Rubric dimensions this essay teaches. */
  dimensions: Dimension[];
  /** Drill id for the one-click practice link. */
  drill: string | null;
  /**
   * A scenario brief for "Practice this in the simulator" — injected as a
   * temporary instruction so the counterpart demands this specific skill.
   */
  simulatorBrief: string | null;
  readingMinutes: number;
};
