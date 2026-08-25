import type { Dimension } from "@/lib/domain";

/**
 * §5.5 — structured multi-session courses.
 *
 * Each lesson is essays → drills → a graded simulation → debrief. Workshops
 * unlock sequentially inside a track; tracks are independently accessible, so
 * someone who came here for one specific conversation next Tuesday is never
 * told to complete a foundations course first.
 */

export type WorkshopLesson = {
  title: string;
  /** Essay slugs, in reading order. */
  essays: string[];
  /** Drill ids to practise before the graded run. */
  drills: string[];
  /** Library persona or generated-scenario brief for the graded simulation. */
  simulation: {
    /** A library persona key, or null to build one from the user's situation. */
    personaKey: string | null;
    brief: string;
    hostility: 1 | 2 | 3 | 4 | 5;
  } | null;
  /** What this lesson is trying to move. */
  dimensions: Dimension[];
};

export type Workshop = {
  slug: string;
  title: string;
  blurb: string;
  track: "foundations" | "opponents" | "situations";
  /** Position within the track; unlocks sequentially. */
  order: number;
  lessons: WorkshopLesson[];
  available: boolean;
};

export const WORKSHOPS: Workshop[] = [
  {
    slug: "foundations-inner-game",
    title: "Foundations: The Inner Game",
    blurb:
      "Teleology, separation of tasks, the horizontal posture, the courage to be disliked, and contribution. Where everything else starts.",
    track: "foundations",
    order: 1,
    available: true,
    lessons: [
      {
        title: "Your fear has a job",
        essays: ["why-you-are-not-afraid-of-him", "the-past-is-not-the-cause"],
        drills: ["story-auditor"],
        simulation: null,
        dimensions: ["composure_under_escalation"],
      },
      {
        title: "Whose problem is this?",
        essays: ["whose-problem-is-this"],
        drills: ["task-sorter"],
        simulation: null,
        dimensions: ["task_confusion"],
      },
      {
        title: "The seat you agreed to sit in",
        essays: ["the-seat-you-agreed-to-sit-in"],
        drills: ["task-sorter"],
        simulation: {
          personaKey: "raymond",
          brief:
            "Raymond will try to put you below him. Stay horizontal without counter-attacking — counter-attacking is still vertical.",
          hostility: 4,
        },
        dimensions: ["verticality"],
      },
      {
        title: "Approval is legible",
        essays: ["approval-is-legible", "you-cannot-change-them"],
        drills: ["hold-the-line"],
        simulation: {
          personaKey: "raymond",
          brief: "He can hear it when you need his approval. Speak without asking for it.",
          hostility: 4,
        },
        dimensions: ["approval_seeking"],
      },
      {
        title: "Detachment is not coldness",
        essays: ["detachment-is-not-coldness", "contribution-as-the-cure-for-anxiety"],
        drills: ["steelman"],
        simulation: {
          personaKey: "margaret",
          brief:
            "Hold the boundary and stay warm. Composure without warmth is the failure mode, not the goal.",
          hostility: 3,
        },
        dimensions: ["detachment_as_contempt"],
      },
    ],
  },
  {
    slug: "hostile-interlocutor",
    title: "The Hostile Interlocutor",
    blurb:
      "The interrogator, the sarcast, the past-dredger, the stonewaller. Four ways a conversation gets taken away from you, and what each one needs.",
    track: "opponents",
    order: 1,
    available: true,
    lessons: [
      {
        title: "The interrogator",
        essays: ["safety-is-the-master-variable", "talk-tentatively"],
        drills: ["hold-the-line"],
        simulation: {
          personaKey: "raymond",
          brief:
            "He asks questions in sequence and will not accept the first answer. Answer briefly, without justifying.",
          hostility: 4,
        },
        dimensions: ["safety_restoration", "over_explanation"],
      },
      {
        title: "The sarcast",
        essays: ["handling-sarcasm"],
        drills: ["sarcasm-decoder"],
        simulation: {
          personaKey: "raymond",
          brief: "Answer the sincere question underneath the insincere one.",
          hostility: 4,
        },
        dimensions: ["avoided_safety_killers"],
      },
      {
        title: "The past-dredger",
        essays: ["content-pattern-relationship", "validation-without-concession"],
        drills: ["pattern-namer"],
        simulation: {
          personaKey: "margaret",
          brief:
            "She has a ledger. Concede the facts, decline the interpretation, and step out to the pattern on the third repetition.",
          hostility: 4,
        },
        dimensions: ["pattern_step_out", "concede_facts"],
      },
      {
        title: "The stonewaller",
        essays: ["silence-as-a-tool", "finding-a-shared-purpose"],
        drills: ["the-pause"],
        simulation: {
          personaKey: "raymond",
          brief:
            "He will go quiet and let you fill it. Do not fill it. The person who fills the silence has taken the lower seat.",
          hostility: 5,
        },
        dimensions: ["shared_purpose", "over_explanation"],
      },
    ],
  },
  {
    slug: "meeting-the-family",
    title: "Meeting the Family",
    blurb:
      "Disapproving parents, the character verdict, and playing a game measured in years rather than in one conversation.",
    track: "situations",
    order: 1,
    available: true,
    lessons: [
      {
        title: "The character verdict",
        essays: ["approval-is-legible", "whose-problem-is-this"],
        drills: ["task-sorter"],
        simulation: {
          personaKey: "raymond",
          brief: "He has already decided what kind of person you are. It is not your task.",
          hostility: 4,
        },
        dimensions: ["task_confusion", "approval_seeking"],
      },
      {
        title: "Conceding without collapsing",
        essays: ["validation-without-concession", "the-specific-apology"],
        drills: ["contrast-builder"],
        simulation: {
          personaKey: "raymond",
          brief:
            "There is something true in what he is saying. Find it, concede it fast, and decline the rest once.",
          hostility: 4,
        },
        dimensions: ["concede_facts", "decline_interpretation"],
      },
      {
        title: "The long game",
        essays: ["you-cannot-change-them", "detachment-is-not-coldness"],
        drills: ["steelman"],
        simulation: {
          personaKey: "raymond",
          brief: "You will see this man at Christmas for the next thirty years. Play accordingly.",
          hostility: 3,
        },
        dimensions: ["shared_purpose", "detachment_as_contempt"],
      },
    ],
  },
  {
    slug: "upward-conversations",
    title: "Upward Conversations",
    blurb:
      "The difficult boss, the performance review, the raise, and the resignation. Power asymmetry without a vertical posture.",
    track: "situations",
    order: 2,
    available: true,
    lessons: [
      {
        title: "The frame in the first ninety seconds",
        essays: ["start-with-heart", "safety-is-the-master-variable"],
        drills: ["contrast-builder"],
        simulation: {
          personaKey: "denise",
          brief:
            "She will open with a complaint to take the frame. Answer it, then take your agenda back.",
          hostility: 3,
        },
        dimensions: ["refused_false_binary", "shared_purpose"],
      },
      {
        title: "The ask",
        essays: ["talk-tentatively", "silence-as-a-tool"],
        drills: ["the-pause"],
        simulation: {
          personaKey: "denise",
          brief: "Name a number. Then stop talking.",
          hostility: 3,
        },
        dimensions: ["tentative_language", "over_explanation"],
      },
      {
        title: "The constraint underneath",
        essays: ["finding-a-shared-purpose", "the-listening-ladder"],
        drills: ["steelman"],
        simulation: {
          personaKey: "denise",
          brief: "She is negotiating from a weaker position than you think. Make it easy to say so.",
          hostility: 3,
        },
        dimensions: ["steelman_paraphrase", "shared_purpose"],
      },
      {
        title: "Leaving well",
        essays: ["the-specific-apology", "content-pattern-relationship"],
        drills: ["pattern-namer"],
        simulation: {
          personaKey: "denise",
          brief: "Resign without apologising for existing and without burning it down.",
          hostility: 4,
        },
        dimensions: ["verticality", "pattern_step_out"],
      },
    ],
  },
  {
    slug: "holding-a-boundary",
    title: "Holding a Boundary",
    blurb: "With a parent, a partner, a friend, a colleague. Staying warm while not moving.",
    track: "situations",
    order: 3,
    available: true,
    lessons: [
      {
        title: "Warm and immovable",
        essays: ["detachment-is-not-coldness", "contrasting"],
        drills: ["contrast-builder"],
        simulation: {
          personaKey: "margaret",
          brief: "Hold it. Stay warm. Both, at once — that is the whole exercise.",
          hostility: 3,
        },
        dimensions: ["contrasting", "detachment_as_contempt"],
      },
      {
        title: "When they cry",
        essays: ["the-story-in-the-middle", "whose-problem-is-this"],
        drills: ["story-auditor"],
        simulation: {
          personaKey: "margaret",
          brief: "Her distress is real and it is also not your task to resolve by folding.",
          hostility: 4,
        },
        dimensions: ["task_confusion", "concede_facts"],
      },
      {
        title: "The guilt ledger",
        essays: ["validation-without-concession", "content-pattern-relationship"],
        drills: ["pattern-namer"],
        simulation: {
          personaKey: "margaret",
          brief: "Everything she gave up is true. None of it settles this.",
          hostility: 4,
        },
        dimensions: ["decline_interpretation", "pattern_step_out"],
      },
      {
        title: "Saying it once",
        essays: ["talk-tentatively", "silence-as-a-tool"],
        drills: ["the-pause"],
        simulation: {
          personaKey: "margaret",
          brief: "Say it once, clearly, and do not relitigate it.",
          hostility: 3,
        },
        dimensions: ["decline_interpretation", "over_explanation"],
      },
    ],
  },
  {
    slug: "delivering-bad-news",
    title: "Delivering Bad News",
    blurb: "Saying the thing plainly, early, and without hiding inside process.",
    track: "situations",
    order: 4,
    available: false,
    lessons: [],
  },
  {
    slug: "when-you-were-wrong",
    title: "When You Were Wrong",
    blurb: "The specific apology. Repair without collapse.",
    track: "situations",
    order: 5,
    available: false,
    lessons: [],
  },
  {
    slug: "the-long-game",
    title: "The Long Game",
    blurb:
      "Relationships you cannot exit. Consistency over time, and knowing when to stop trying.",
    track: "situations",
    order: 6,
    available: false,
    lessons: [],
  },
];

/**
 * Programmes that still have a job.
 *
 * "Foundations: The Inner Game" and "The Hostile Interlocutor" were absorbed
 * wholesale by the Mind and Talk curriculum — same essays, same drills, same
 * order — so keeping them on a second shelf was the scatter the library was
 * rebuilt to remove. They stay resolvable by slug (old links, stored progress
 * rows) but no longer appear anywhere as something to start.
 *
 * The situational programmes survive because they are not duplicates: they
 * take the curriculum's skills into one specific room.
 */
export const RETIRED = new Set(["foundations-inner-game", "hostile-interlocutor"]);

export function livePrograms(): Workshop[] {
  return WORKSHOPS.filter((w) => !RETIRED.has(w.slug));
}

export function getWorkshop(slug: string): Workshop | null {
  return WORKSHOPS.find((w) => w.slug === slug) ?? null;
}

export const TRACKS = [
  { id: "foundations" as const, title: "Foundations", blurb: "The inner game." },
  { id: "opponents" as const, title: "Opponents", blurb: "Who you are up against." },
  { id: "situations" as const, title: "Situations", blurb: "The rooms you have to walk into." },
];
