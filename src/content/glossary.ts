/**
 * §4 — every term, cross-linked.
 *
 * §2.4 requires the renamed vocabulary to be used consistently everywhere, so
 * the glossary is also where the renaming is documented: the Listening Ladder,
 * Purpose Finding, the Honest Path, the False Binary, Comfortable Stories.
 * These are plain-language equivalents, not the source acronyms.
 */
export type GlossaryEntry = {
  term: string;
  definition: string;
  /** Essay slugs that develop this idea. */
  essays: string[];
};

export const GLOSSARY: GlossaryEntry[] = [
  {
    term: "Separation of tasks",
    definition:
      "Every choice belongs to whoever lives with its consequences. Your conduct, honesty and composure are yours; another person's approval, opinion and emotional reaction are theirs. It tells you what you control, not what you owe.",
    essays: ["whose-problem-is-this", "you-cannot-change-them"],
  },
  {
    term: "Vertical relationship",
    definition:
      "A relationship that ranks people as superior and inferior. Both directions count: self-lowering and self-elevating are equally vertical, and counter-attacking is not the opposite of being talked down to — it is the same ladder climbed from the other end.",
    essays: ["the-seat-you-agreed-to-sit-in"],
  },
  {
    term: "Horizontal relationship",
    definition:
      "A relationship treating people as different in role but equal in worth. Not coolness or neutrality — you can be warm, delighted and generous from a level seat. It is the precondition for safety.",
    essays: ["the-seat-you-agreed-to-sit-in", "detachment-is-not-coldness"],
  },
  {
    term: "Teleology",
    definition:
      "Reading an emotion by what it is for rather than where it came from. Dread before a hard conversation often serves a goal — pre-emptive retreat, a ready-made excuse, or recruiting rescue. A therapeutic stance, not an empirical claim, and it does not account for trauma.",
    essays: ["why-you-are-not-afraid-of-him", "the-past-is-not-the-cause"],
  },
  {
    term: "The courage to be disliked",
    definition:
      "The willingness to be thought badly of, and to proceed anyway. Practically: needing approval hands the other person the steering wheel, and it is audible.",
    essays: ["approval-is-legible"],
  },
  {
    term: "Contribution",
    definition:
      "Being useful in the room you are in. The destination of the inner game rather than a decoration on it — separation of tasks is the entrance. Detachment without contribution curdles into avoidance or contempt.",
    essays: ["contribution-as-the-cure-for-anxiety", "detachment-is-not-coldness"],
  },
  {
    term: "Safety",
    definition:
      "The master variable. When it fails, people retreat into silence or violence, and the content becomes undiscussable regardless of how well it is argued. Only two things threaten it: a belief that you do not share a purpose, and a belief that you do not respect them.",
    essays: ["safety-is-the-master-variable"],
  },
  {
    term: "Silence and violence",
    definition:
      "The two exits from an unsafe conversation. Silence is withdrawing, masking, sarcasm, appeasing — and over-explaining. Violence is controlling, labelling, attacking, interrupting. Neither is about the topic.",
    essays: ["safety-is-the-master-variable"],
  },
  {
    term: "The False Binary",
    definition:
      "The belief that you must choose between honesty and the relationship. Either I say what I think and this becomes a fight, or I keep the peace and swallow it. Usually a failure of imagination, and usually manufactured in advance as a reason not to have the conversation.",
    essays: ["start-with-heart"],
  },
  {
    term: "Comfortable Stories",
    definition:
      "The three self-serving interpretations people reach for under pressure. Victim: I did nothing to deserve this. Villain: they are malicious. Helpless: nothing can be done. Each removes your responsibility while making you the reasonable party.",
    essays: ["the-story-in-the-middle"],
  },
  {
    term: "The Path to Action",
    definition:
      "See or hear, tell a story, feel, act. The story is the only controllable link, and it is invisible because it is fast — it presents itself as what happened rather than as an interpretation of it.",
    essays: ["the-story-in-the-middle"],
  },
  {
    term: "Contrasting",
    definition:
      "A two-part repair for a misread: what you do NOT mean, then what you DO mean. The negation comes first because the misinterpretation is occupying all of their attention. It never softens the substance.",
    essays: ["contrasting"],
  },
  {
    term: "Agree, Build, Compare",
    definition:
      "Concede what is true, extend what is incomplete, and only then state where you differ. By the time you reach Compare, the disagreement has shrunk to its actual size.",
    essays: ["validation-without-concession"],
  },
  {
    term: "The Listening Ladder",
    definition:
      "Four rungs for when someone has stopped talking: Ask, Mirror, Paraphrase, Prime. Climb in order and stop as soon as it works. Paraphrasing their case at full strength is the strongest available signal of confidence.",
    essays: ["the-listening-ladder"],
  },
  {
    term: "Purpose Finding",
    definition:
      "Commit to find a shared purpose, Recognise the purpose behind their strategy, Invent a purpose you can both hold, Brainstorm new strategies. Hostile tactics usually serve protective goals — recognise it silently, never announce it.",
    essays: ["finding-a-shared-purpose"],
  },
  {
    term: "The Honest Path",
    definition:
      "Share the facts, tell your story, ask for theirs, talk tentatively, and encourage testing. The order matters: facts are the least contestable thing you have, so they go first.",
    essays: ["talk-tentatively", "validation-without-concession"],
  },
  {
    term: "Content, Pattern, Relationship",
    definition:
      "Three levels of escalation. The instance, the recurrence, and what the recurrence means for what you two are. Climb one rung at a time and only when the one below has genuinely failed.",
    essays: ["content-pattern-relationship"],
  },
  {
    term: "The safety-killers",
    definition:
      "Labelling, sarcasm, absolutes, and always/never. The four cheapest ways to end a productive conversation, and the ones most likely to arrive when you are already losing.",
    essays: ["safety-is-the-master-variable", "handling-sarcasm"],
  },
  {
    term: "Approval-seeking index",
    definition:
      "Measured in your sessions from vocal expression: the density of hedges, nervous laughter, permission-asking and self-deprecation. Not a judgement — a measurement of the most legible tell a skilled adversary reads.",
    essays: ["approval-is-legible"],
  },
  {
    term: "Detachment-as-contempt",
    definition:
      "The inverse failure of the inner game. Composure holds, warmth falls away, and non-attachment to the verdict becomes indistinguishable from writing the person off. Detached from the verdict, attached to the person.",
    essays: ["detachment-is-not-coldness"],
  },
  {
    term: "Underlying purpose",
    definition:
      "The protective goal beneath a counterpart's hostility — something a reasonable person could feel, which they would never state and often could not name. In the simulator it is withheld until the debrief, because discovering it is the point.",
    essays: ["finding-a-shared-purpose", "contribution-as-the-cure-for-anxiety"],
  },
];
