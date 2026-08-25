/**
 * The curriculum.
 *
 * Two halves, named for what they are: MIND and TALK.
 *
 * MIND is the philosophy — what is yours, what is not, why you feel what you
 * feel, and what freedom is actually for. TALK is the craft — what to say when
 * someone is angry with you and you have to stay in the room.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * On mixing philosophies
 *
 * Everything in MIND has to agree with everything else in MIND, or the
 * product is teaching a contradiction. Three traditions sit here and they
 * cohere unusually well:
 *
 *   ADLERIAN individual psychology — separation of tasks, teleology,
 *   horizontal relationships, community feeling, the courage to be disliked.
 *
 *   STOICISM — Epictetus's dichotomy of control is separation of tasks
 *   reached nineteen centuries earlier; the Stoic account of emotion (a
 *   judgment we assent to, not a thing that happens to us) is Adler's
 *   teleology in different words; and oikeiôsis — the widening circle of
 *   social affinity — is community feeling.
 *
 *   FRANKL — trained in Adler's circle before breaking with him. Meaning
 *   through responsibility, and the freedom to choose one's stance, is the
 *   same shape as the courage to be disliked.
 *
 * The one real tension is worth naming rather than hiding: Stoic apatheia can
 * read as not caring, and Adlerian non-attachment can read as contempt. They
 * fail in the same direction, which is why *Detachment Is Not Coldness* and
 * the essays on contribution are load-bearing rather than decorative. Both
 * traditions insist the freedom is for something — Marcus on being made for
 * cooperation, Adler on being useful in the room.
 *
 * Deliberately excluded: anything determinist (the past made you this way),
 * anything that treats detachment as the destination, and anything that
 * treats other people primarily as obstacles.
 * ─────────────────────────────────────────────────────────────────────────
 */

export type Section = "mind" | "talk";

export type Step =
  | { kind: "read"; slug: string }
  | { kind: "drill"; id: string }
  /**
   * Practice is skippable by design. §5.4 makes drills the habit and the
   * simulator the test, and an adult who came here because of a conversation
   * on Thursday should not be blocked by a rehearsal they are not ready for.
   * A skipped step is remembered and shown on the path, not silently dropped.
   */
  | { kind: "practice"; personaKey: string; hostility: 1 | 2 | 3 | 4 | 5; brief: string };

export type Unit = {
  slug: string;
  title: string;
  /** One line. Shown under the unit title, nowhere else. */
  summary: string;
  steps: Step[];
};

export type Track = {
  slug: string;
  section: Section;
  title: string;
  /** The question this track answers, in the user's words. */
  question: string;
  units: Unit[];
};

export const TRACKS: Track[] = [
  /* ═══════════════════════════ MIND ═══════════════════════════ */
  {
    slug: "whats-mine",
    section: "mind",
    title: "What Is Yours",
    question: "Which of this is actually mine to carry?",
    units: [
      {
        slug: "the-dichotomy",
        title: "The Dichotomy of Control",
        summary: "Epictetus, and the oldest useful distinction there is.",
        steps: [
          { kind: "read", slug: "the-dichotomy-of-control" },
          { kind: "read", slug: "whose-problem-is-this" },
          { kind: "drill", id: "task-sorter" },
        ],
      },
      {
        slug: "their-verdict",
        title: "Their Verdict Is Not Yours",
        summary: "Why trying to own someone's opinion of you fails, mechanically.",
        steps: [
          { kind: "read", slug: "you-cannot-change-them" },
          { kind: "drill", id: "task-sorter" },
          {
            kind: "practice",
            personaKey: "raymond",
            hostility: 4,
            brief:
              "He has already decided what kind of person you are. That verdict is his task. State your position without reaching for it.",
          },
        ],
      },
    ],
  },
  {
    slug: "courage",
    section: "mind",
    title: "The Courage to Be Disliked",
    question: "Why does needing to be liked cost me so much?",
    units: [
      {
        slug: "freedom",
        title: "Freedom Is the Willingness to Be Disliked",
        summary: "The central claim, and what it actually asks of you.",
        steps: [
          { kind: "read", slug: "the-courage-to-be-disliked" },
          { kind: "read", slug: "approval-is-legible" },
          { kind: "drill", id: "hold-the-line" },
        ],
      },
      {
        slug: "horizontal",
        title: "Horizontal Relationships",
        summary: "Why praise is a vertical move, and what to do instead.",
        steps: [
          { kind: "read", slug: "the-seat-you-agreed-to-sit-in" },
          { kind: "read", slug: "encouragement-not-praise" },
          {
            kind: "practice",
            personaKey: "raymond",
            hostility: 4,
            brief:
              "He will try to seat you below him. Do not take the seat — and do not try to take his. Counter-attacking is the same ladder.",
          },
        ],
      },
      {
        slug: "life-lies",
        title: "Life Lies",
        summary: "The reasons you have manufactured for not doing the thing.",
        steps: [
          { kind: "read", slug: "life-lies" },
          { kind: "read", slug: "why-you-are-not-afraid-of-him" },
          { kind: "drill", id: "story-auditor" },
        ],
      },
    ],
  },
  {
    slug: "why-you-feel",
    section: "mind",
    title: "Why You Feel This",
    question: "Where does the dread actually come from?",
    units: [
      {
        slug: "teleology",
        title: "Purpose, Not Cause",
        summary: "Adler and the Stoics agree: the feeling is doing a job.",
        steps: [
          { kind: "read", slug: "why-you-are-not-afraid-of-him" },
          { kind: "read", slug: "the-discipline-of-assent" },
          { kind: "drill", id: "story-auditor" },
        ],
      },
      {
        slug: "the-past",
        title: "The Past Is Not the Cause",
        summary: "The most useful idea here, and the one most easily abused.",
        steps: [
          { kind: "read", slug: "the-past-is-not-the-cause" },
          { kind: "read", slug: "where-this-framework-breaks" },
        ],
      },
    ],
  },
  {
    slug: "contribution",
    section: "mind",
    title: "What Freedom Is For",
    question: "I have stopped needing their approval. Now what?",
    units: [
      {
        slug: "not-coldness",
        title: "Detachment Is Not Coldness",
        summary: "The failure this framework produces in its best students.",
        steps: [
          { kind: "read", slug: "detachment-is-not-coldness" },
          { kind: "drill", id: "steelman" },
          {
            kind: "practice",
            personaKey: "margaret",
            hostility: 3,
            brief:
              "Hold the boundary and stay warm. Both at once. Composure that costs you warmth is the failure, not the goal.",
          },
        ],
      },
      {
        slug: "community-feeling",
        title: "Being Useful in the Room",
        summary: "Community feeling, oikeiôsis, and the cure for self-focus.",
        steps: [
          { kind: "read", slug: "contribution-as-the-cure-for-anxiety" },
          { kind: "read", slug: "made-for-cooperation" },
          { kind: "drill", id: "steelman" },
        ],
      },
    ],
  },

  /* ═══════════════════════════ TALK ═══════════════════════════ */
  {
    slug: "safety",
    section: "talk",
    title: "Safety First",
    question: "Why does it go wrong so fast?",
    units: [
      {
        slug: "master-variable",
        title: "Safety Is the Master Variable",
        summary: "The content is almost never the problem.",
        steps: [
          { kind: "read", slug: "safety-is-the-master-variable" },
          { kind: "read", slug: "start-with-heart" },
          { kind: "drill", id: "contrast-builder" },
        ],
      },
      {
        slug: "the-story",
        title: "The Story in the Middle",
        summary: "See, tell yourself a story, feel, act. Only one link is yours.",
        steps: [
          { kind: "read", slug: "the-story-in-the-middle" },
          { kind: "drill", id: "story-auditor" },
          {
            kind: "practice",
            personaKey: "denise",
            hostility: 3,
            brief:
              "She will open with a complaint to take the frame. Notice the story you tell yourself about it before you answer.",
          },
        ],
      },
    ],
  },
  {
    slug: "saying-it",
    section: "talk",
    title: "Saying It",
    question: "How do I say the true thing without detonating?",
    units: [
      {
        slug: "contrasting",
        title: "Contrasting",
        summary: "What you don't mean, then what you do. That order.",
        steps: [
          { kind: "read", slug: "contrasting" },
          { kind: "drill", id: "contrast-builder" },
        ],
      },
      {
        slug: "tentative",
        title: "Talk Tentatively",
        summary: "Soften the certainty. Never the substance.",
        steps: [
          { kind: "read", slug: "talk-tentatively" },
          { kind: "read", slug: "the-specific-apology" },
          { kind: "drill", id: "contrast-builder" },
        ],
      },
      {
        slug: "silence",
        title: "Silence as a Tool",
        summary: "The person who fills the gap has taken the lower seat.",
        steps: [
          { kind: "read", slug: "silence-as-a-tool" },
          { kind: "drill", id: "the-pause" },
          {
            kind: "practice",
            personaKey: "raymond",
            hostility: 5,
            brief: "He will go quiet and wait for you to fill it. Do not fill it.",
          },
        ],
      },
    ],
  },
  {
    slug: "hearing-it",
    section: "talk",
    title: "Hearing It",
    question: "How do I listen when I badly want to argue?",
    units: [
      {
        slug: "ladder",
        title: "The Listening Ladder",
        summary: "Ask, mirror, paraphrase, prime — and stop when it works.",
        steps: [
          { kind: "read", slug: "the-listening-ladder" },
          { kind: "drill", id: "steelman" },
        ],
      },
      {
        slug: "concede",
        title: "Validation Without Concession",
        summary: "Concede the facts fast. Decline the interpretation once.",
        steps: [
          { kind: "read", slug: "validation-without-concession" },
          { kind: "drill", id: "steelman" },
          {
            kind: "practice",
            personaKey: "margaret",
            hostility: 4,
            brief:
              "Everything she gave up is true. None of it settles this. Concede the facts, decline the verdict.",
          },
        ],
      },
      {
        slug: "sarcasm",
        title: "Handling Sarcasm",
        summary: "Answer the sincere question underneath the insincere one.",
        steps: [
          { kind: "read", slug: "handling-sarcasm" },
          { kind: "drill", id: "sarcasm-decoder" },
        ],
      },
    ],
  },
  {
    slug: "when-it-recurs",
    section: "talk",
    title: "When It Keeps Happening",
    question: "We have had this argument nine times. Now what?",
    units: [
      {
        slug: "pattern",
        title: "Content, Pattern, Relationship",
        summary: "Three rungs, and when to climb.",
        steps: [
          { kind: "read", slug: "content-pattern-relationship" },
          { kind: "drill", id: "pattern-namer" },
        ],
      },
      {
        slug: "purpose",
        title: "Finding a Shared Purpose",
        summary: "Hostile strategies usually serve protective goals.",
        steps: [
          { kind: "read", slug: "finding-a-shared-purpose" },
          { kind: "drill", id: "steelman" },
          {
            kind: "practice",
            personaKey: "raymond",
            hostility: 4,
            brief:
              "Look past what he is demanding to what it is protecting. Find it — and do not name it out loud.",
          },
        ],
      },
    ],
  },
];

export const SECTIONS = [
  {
    id: "mind" as const,
    title: "Mind",
    tagline: "What is yours, what is not, and what freedom is for.",
    sources: "Adler · Epictetus · Marcus Aurelius · Frankl",
  },
  {
    id: "talk" as const,
    title: "Talk",
    tagline: "What to actually say when someone is angry with you.",
    sources: "Dialogue under pressure · principled negotiation",
  },
];

export function tracksIn(section: Section): Track[] {
  return TRACKS.filter((t) => t.section === section);
}

export function getTrack(slug: string): Track | null {
  return TRACKS.find((t) => t.slug === slug) ?? null;
}

/**
 * Flat list of every step, in curriculum order.
 *
 * Carries the step's index *within its unit*, not within the flattened list,
 * because that index is half of the storage key. Deriving it later with
 * indexOf does not work — flattening copies each step into a new object, so
 * identity lookup against the original array always misses.
 */
export function allSteps(track: Track): Array<Step & { unit: string; index: number; key: string }> {
  return track.units.flatMap((u) =>
    u.steps.map((s, index) => ({
      ...s,
      unit: u.slug,
      index,
      key: stepKey(track.slug, u.slug, index),
    })),
  );
}

export function stepKey(trackSlug: string, unitSlug: string, index: number): string {
  return `${trackSlug}/${unitSlug}/${index}`;
}

export type TrackTally = {
  track: Track;
  total: number;
  done: number;
  skipped: number;
  /** Percentage complete, counting only steps actually done. */
  pct: number;
};

/** Where a track stands, for progress rings and ordering. */
export function tally(track: Track, progress: Map<string, StepStateLike>): TrackTally {
  const steps = allSteps(track);
  const states = steps.map((s) => progress.get(s.key));
  const done = states.filter((x) => x === "done").length;
  return {
    track,
    total: steps.length,
    done,
    skipped: states.filter((x) => x === "skipped").length,
    pct: steps.length ? Math.round((done / steps.length) * 100) : 0,
  };
}

/** Structural mirror of StepState in the store, kept local to avoid a cycle. */
type StepStateLike = "done" | "skipped";

export type NextStep = {
  step: Step & { unit: string; index: number; key: string };
  track: Track;
  unitTitle: string;
};

/**
 * The first step not yet done or skipped, in curriculum order.
 *
 * Prefers a track already underway — a half-finished path is a stronger pull
 * than a fresh one, and it stops the dashboard from bouncing someone between
 * four tracks they have each read one essay of. Falls back to the first
 * untouched track, which for a new account is the first step of Mind.
 */
export function nextStep(progress: Map<string, StepStateLike>): NextStep | null {
  const ordered = [
    ...TRACKS.filter((t) => allSteps(t).some((s) => progress.has(s.key))),
    ...TRACKS.filter((t) => !allSteps(t).some((s) => progress.has(s.key))),
  ];

  for (const track of ordered) {
    for (const step of allSteps(track)) {
      if (progress.has(step.key)) continue;
      const unit = track.units.find((u) => u.slug === step.unit);
      return { step, track, unitTitle: unit?.title ?? track.title };
    }
  }
  return null;
}

/** Every skipped step, resolved back to its track and unit, for the roadmap notice. */
export function skippedStepsDetail(progress: Map<string, StepStateLike>): NextStep[] {
  const out: NextStep[] = [];
  for (const track of TRACKS) {
    for (const step of allSteps(track)) {
      if (progress.get(step.key) !== "skipped") continue;
      const unit = track.units.find((u) => u.slug === step.unit);
      out.push({ step, track, unitTitle: unit?.title ?? track.title });
    }
  }
  return out;
}
