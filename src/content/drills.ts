import type { Dimension } from "@/lib/domain";

/**
 * §5.4 — two-to-five minute reps.
 *
 * Drills build the muscle the simulator tests. High frequency, low friction,
 * and — unlike the simulator — safe to gamify. The daily streak lives here and
 * nowhere else: a streak counter on hostile rehearsal would push exactly the
 * behaviour the session limits in §9.6 exist to interrupt.
 */

export type DrillKind = "sort" | "write" | "voice";

export type SortCard = {
  text: string;
  answer: "mine" | "theirs";
  /** Shown after the user commits. Ambiguous cards need the reasoning. */
  rationale: string;
};

export type Drill = {
  id: string;
  /** Maps to the drill_attempts enum. */
  dbType:
    | "task_sorter"
    | "contrast_builder"
    | "story_auditor"
    | "steelman"
    | "sarcasm_decoder"
    | "hold_the_line"
    | "the_pause"
    | "pattern_namer";
  title: string;
  blurb: string;
  kind: DrillKind;
  minutes: number;
  dimension: Dimension;
  /** The instruction shown above the input. */
  instruction: string;
  /** Prompts cycled through on each attempt. */
  prompts: string[];
  /** Only for `sort`. */
  cards?: SortCard[];
  /** How the model should grade a `write` drill. */
  rubric?: string;
  available: boolean;
};

export const DRILLS: Drill[] = [
  {
    id: "task-sorter",
    dbType: "task_sorter",
    title: "Task Sorter",
    blurb: "Sort what is yours from what is theirs. Some of these are genuinely hard.",
    kind: "sort",
    minutes: 3,
    dimension: "task_confusion",
    instruction:
      "For each one, ask a single question: who ultimately lives with the consequence of this?",
    prompts: [],
    available: true,
    cards: [
      {
        text: "Whether I told him the truth",
        answer: "mine",
        rationale:
          "Yours entirely. What you say is the one part of this that is fully inside your control.",
      },
      {
        text: "Whether he respects me for it",
        answer: "theirs",
        rationale:
          "His. Respect is generated inside him, on his terms. You can be worth respecting; you cannot issue the verdict.",
      },
      {
        text: "Whether I raised my voice",
        answer: "mine",
        rationale: "Yours. Conduct is always yours, including under provocation.",
      },
      {
        text: "Whether she stays with me",
        answer: "theirs",
        rationale:
          "Hers. This is the hardest one on the list to accept, and accepting it is what makes it possible to stop auditioning.",
      },
      {
        text: "Whether my mother feels lonely",
        answer: "theirs",
        rationale:
          "Hers — but read carefully. Separation of tasks tells you what you control, not what you owe. If you are the only person who visits, that remains a fact you live with.",
      },
      {
        text: "Whether I visit my mother this month",
        answer: "mine",
        rationale: "Yours. This is the version of the previous card that you can actually act on.",
      },
      {
        text: "Whether he understands what I meant",
        answer: "theirs",
        rationale:
          "His. You control clarity. Whether clarity converts into understanding happens somewhere you have no access to — which is why saying it a fifth time does not work.",
      },
      {
        text: "Whether I was clear",
        answer: "mine",
        rationale: "Yours, and it is the thing people skip while chasing the previous card.",
      },
      {
        text: "Whether my colleague gets the promotion",
        answer: "theirs",
        rationale: "Not yours, and treating it as yours is where a lot of workplace bitterness starts.",
      },
      {
        text: "Whether I put my name forward",
        answer: "mine",
        rationale: "Yours, and the only part of that situation you were ever holding.",
      },
      {
        text: "Whether she stops being angry",
        answer: "theirs",
        rationale:
          "Hers. You can decline to feed it. You cannot end it, and trying is what produces over-explaining.",
      },
      {
        text: "Whether I apologise for the thing I actually did",
        answer: "mine",
        rationale:
          "Yours. Note the wording — apologising for an act is yours to do. Apologising for existing is a different move.",
      },
      {
        text: "Whether my child is safe",
        answer: "mine",
        rationale:
          "Yours, and this is where the framework's limits show. Separation of tasks assumes adults carrying their own consequences. Where that assumption fails, so does the sorting.",
      },
      {
        text: "Whether my adult brother sorts his life out",
        answer: "theirs",
        rationale:
          "His. Painful, and still true. The previous card and this one are the two edges of the same idea.",
      },
      {
        text: "Whether they think I am a good person",
        answer: "theirs",
        rationale:
          "Theirs. Whether you are one is yours. People spend years working on the wrong one of those.",
      },
    ],
  },

  {
    id: "contrast-builder",
    dbType: "contrast_builder",
    title: "Contrast Builder",
    blurb: "They have misread you. Write the repair: what you do not mean, then what you do.",
    kind: "write",
    minutes: 4,
    dimension: "contrasting",
    instruction:
      "Write the two-part repair. The negation comes FIRST — the misread is occupying all of their attention, and nothing you say lands until it is cleared.",
    prompts: [
      "\"So what you're saying is I'm a bad mother. Just say it.\"",
      "\"Right, so I'm the problem. Everything was fine until you decided I was the problem.\"",
      "\"You think I'm stupid. You've always thought I was stupid.\"",
      "\"Oh, so now you're too good for this family.\"",
      "\"You're only saying this because you're planning to leave.\"",
      "\"So my thirty years here count for nothing.\"",
      "\"You've clearly already made your mind up, so why are we even talking.\"",
    ],
    rubric: `Score a contrasting repair out of 100.

Required structure: a clear statement of what the speaker does NOT mean, followed by what they DO mean. Order matters — a "do" without a preceding "don't" is not contrasting and scores below 40.

Score highly when:
- The "don't" addresses the SPECIFIC misread in the hostile line, not a generic reassurance. "I'm not attacking you" is generic; "I'm not saying you were a bad mother" is specific.
- The "do" states an actual position rather than evaporating into niceness. Contrasting softens the misreading, never the substance.
- It is short. Two sentences is ideal. A paragraph is over-explaining and should lose marks.
- It does not apologise for having a position.

Score low when: the "don't" is missing or comes second; the "do" concedes the actual point to buy peace; it is padded with hedges; or it counter-attacks.

Return a verdict, what worked, what missed, and a model answer in the user's own register.`,
    available: true,
  },

  {
    id: "story-auditor",
    dbType: "story_auditor",
    title: "Story Auditor",
    blurb:
      "Describe a real recent conflict. We separate what happened from what you told yourself about it.",
    kind: "write",
    minutes: 5,
    dimension: "composure_under_escalation",
    instruction:
      "Describe something that actually happened recently — what was said, what you concluded, how you felt, what you did. Write it the way you would tell a friend.",
    prompts: [
      "A recent conflict. What happened, and what did you make it mean?",
    ],
    rubric: `You are auditing a user's account of a real conflict, using the path: see/hear → tell a story → feel → act.

Return a structured audit:

1. FACTS — only what a camera would have recorded. Words said, actions taken. Strip every interpretation. Be strict: "he snapped at me" is a story; "he raised his voice and left the room" is a fact.

2. THE STORY — the interpretation the user layered on top. Quote their own framing back where possible.

3. WHICH COMFORTABLE STORY — Victim ("I did nothing to deserve this"), Villain ("they are malicious"), Helpless ("nothing can be done"), or none. Say which and cite the phrase that gives it away. "None" is a legitimate answer and should be used when the account is genuinely even-handed.

4. THE MISSING QUESTION — the one thing they have not considered about the other person's position. A useful one, not a scolding one.

5. A REWRITE — the same events, told with the interpretation removed and one honest alternative reading added.

Be warm and be direct. This person has just handed you something real from their life. Do not flatter them, and do not lecture them. The score reflects how much interpretation was mixed into their account of the facts — a lower score means more story, and that is information, not a failing.`,
    available: true,
  },

  {
    id: "steelman",
    dbType: "steelman",
    title: "Steelman",
    blurb: "Argue their case better than they made it. Scored on fairness, not agreement.",
    kind: "write",
    minutes: 5,
    dimension: "steelman_paraphrase",
    instruction:
      "Make their case at full strength — strong enough that they would sign it. You are not agreeing. You are demonstrating that you understood.",
    prompts: [
      "Your father-in-law: \"She was fine before. She had a job here, her sister ten minutes away, Sunday lunches. Then you show up and now she's four hours away in a flat she can't afford, and I'm supposed to act like that was her idea.\"",
      "Your manager: \"I can't give you the raise. And frankly, in a quarter where I'm being asked to find twenty percent, being asked for one is a bit tone deaf.\"",
      "Your mother: \"I drove two hours. I'm not asking to move in, I'm asking to sit in a kitchen. And apparently that's a whole conversation now, with a schedule.\"",
      "Your ex: \"You didn't leave because you were unhappy. You left because it got hard and you've never once stayed for the hard bit.\"",
      "Your co-founder: \"You've been checked out for four months. I've been carrying this thing on my own and you want an equal say in what happens to it.\"",
    ],
    rubric: `Score a steelman out of 100.

The test is simple: would the person whose position this is read it and say "yes — that is what I mean, and you have put it better than I did"?

Score highly when:
- It includes the strongest version of their argument, including any part that is genuinely true.
- It names what they are actually protecting, not just what they are complaining about.
- It carries the emotional weight, not only the logical structure. A steelman that is technically complete but bloodless has missed the point.
- It does not smuggle in a rebuttal. No "but", no "although", no closing turn back to the user's own view.

Score low when: it is a strawman in polite clothes; it is a setup for a counter-argument; it concedes everything (that is capitulation, not steelmanning); or it psychoanalyses them instead of stating their case.

Note that agreement is NOT required and should not be rewarded. A perfect steelman can be written by someone who thinks the position is entirely wrong.`,
    available: true,
  },

  {
    id: "sarcasm-decoder",
    dbType: "sarcasm_decoder",
    title: "Sarcasm Decoder",
    blurb: "Find the sincere question under the insincere one, and answer that instead.",
    kind: "write",
    minutes: 3,
    dimension: "avoided_safety_killers",
    instruction:
      "Write two things: the sincere question hiding underneath, and a straight answer to it. Do not engage the sarcasm itself.",
    prompts: [
      "\"Oh, well, you'd know all about commitment, wouldn't you.\"",
      "\"No, no, by all means. You've clearly thought about this a lot more than I have.\"",
      "\"Must be nice, being able to just decide things.\"",
      "\"I'm sure your friends all think you're very brave.\"",
      "\"Well, we can't all be as busy as you.\"",
      "\"Great. Another one of your plans.\"",
    ],
    rubric: `Score a sarcasm decode out of 100.

Sarcasm is a sincere grievance delivered with deniability. The skill is answering the grievance and ignoring the delivery.

Score highly when:
- The identified sincere question is the real one. "Must be nice, being able to just decide things" is usually "you made a decision that affected me without me" — not a comment about convenience.
- The straight answer engages the grievance honestly and without defensiveness.
- The response does not acknowledge the sarcasm at all. Naming it ("there's no need for that tone") escalates and scores low.
- It does not return sarcasm.

Score low when: it answers the literal words; it names or scolds the tone; it returns fire; or it apologises reflexively.`,
    available: true,
  },

  {
    id: "pattern-namer",
    dbType: "pattern_namer",
    title: "Pattern Namer",
    blurb: "The same grievance, three times. Stop arguing the instance and name the pattern.",
    kind: "write",
    minutes: 4,
    dimension: "pattern_step_out",
    instruction:
      "You have now answered this three times. Write the step-out: name the pattern instead of relitigating the instance.",
    prompts: [
      "1. \"You never told me you were moving.\"  2. \"I had to hear it from your sister.\"  3. \"You couldn't even pick up a phone.\"",
      "1. \"You're always late.\"  2. \"Same as your birthday.\"  3. \"And the thing at Easter.\"",
      "1. \"You don't listen to me.\"  2. \"You're not listening now.\"  3. \"See, you've gone again.\"",
      "1. \"You always take her side.\"  2. \"Like at the wedding.\"  3. \"And you're doing it right now.\"",
    ],
    rubric: `Score a pattern step-out out of 100.

The move: stop defending the third instance and name what keeps happening between the two of you.

Score highly when:
- It names the PATTERN, not the instance. "This is the third time we've come back to this" is a start; "every time we talk, we end up here, and I don't think it's really about the phone call" is the move.
- It is descriptive rather than accusatory. "You always do this" is a safety-killer and is itself the pattern.
- It is tentative about the interpretation while being clear about the observation.
- It invites them into the observation rather than delivering a verdict on them.

Score low when: it argues instance three; it uses always/never; it diagnoses the other person's motives; or it escalates to the relationship level too fast — content → pattern → relationship is a ladder, and skipping to the top is a threat.`,
    available: true,
  },

  {
    id: "hold-the-line",
    dbType: "hold_the_line",
    title: "Hold the Line",
    blurb: "One hostile line, spoken aloud. You get one reply. Voice drill.",
    kind: "voice",
    minutes: 3,
    dimension: "concede_facts",
    instruction:
      "They say one thing. You get one reply — then it ends. Concede what is true, decline the rest, and stop talking.",
    prompts: [],
    available: false,
  },

  {
    id: "the-pause",
    dbType: "the_pause",
    title: "The Pause",
    blurb:
      "A provocation lands. You must wait three full seconds before speaking. Voice drill.",
    kind: "voice",
    minutes: 2,
    dimension: "over_explanation",
    instruction:
      "Trains against the fill-the-silence reflex. Three seconds is much longer than it sounds.",
    prompts: [],
    available: false,
  },
];

export function getDrill(id: string): Drill | null {
  return DRILLS.find((d) => d.id === id) ?? null;
}
