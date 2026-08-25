import "server-only";

import {
  guardPersonaConfig,
  personaConfigSchema,
  situationProfileSchema,
  type Intake,
  type PersonaConfig,
  type SituationProfile,
} from "@/lib/domain";
import { TACTIC_LABELS, USER_PATTERN_LABELS } from "@/lib/domain";
import { llm, MODELS, REASONING } from "@/lib/llm";
import { livePrograms } from "@/content/workshops";
import { resolveTimebox } from "@/lib/session-limits";

/**
 * §5.1 — intake becomes a SituationProfile, and the profile becomes a
 * counterpart.
 *
 * Two calls rather than one. The profile is a reading of the *user* — their
 * failure mode, the tasks they are trying to own that are not theirs, the
 * comfortable story they are probably running — and it is reused by the
 * workshop recommendation, the prep sheet, and the debrief. The persona is a
 * fully specified *other person*. Fusing them into one call reliably produces
 * a persona that is a description of the user's complaint rather than a
 * character with its own interior, and the whole product depends on that
 * interior existing.
 */

const PROFILE_SYSTEM = `You read what someone has written about a conversation they are dreading, and you produce a structured reading of their situation for Level Ground, a training product for difficult conversations.

The product teaches an integration of two bodies of thought, and your reading must be in those terms:

INNER (Adlerian). Separation of tasks: every choice belongs to whoever lives with its consequences. Another person's approval, opinion and emotional reaction are THEIR task; your conduct, honesty and composure are yours. Most conversational suffering comes from trying to own tasks that are not yours. Relationships are vertical (ranking people) or horizontal (different in role, equal in worth). Emotions serve goals rather than being caused by events.

OUTER (dialogue under pressure). Safety is the master variable: when a conversation turns hostile, people retreat into SILENCE (withdrawing, masking, sarcasm, over-explaining, appeasing) or VIOLENCE (controlling, labeling, attacking). The chain runs see/hear → tell a story → feel → act, and the three comfortable stories are Victim ("I did nothing"), Villain ("they're malicious"), and Helpless ("nothing can be done").

Fields:
- summary: two or three sentences, in your own words, in the second person. What is actually happening here.
- counterpartRole: how the user would name this person in a sentence.
- counterpartTactics: what this person actually DOES when it turns. Only what the text supports.
- userFailureMode: silence, violence, or mixed. Over-explaining, appeasing and reflexive apology are all silence.
- userSpecificPatterns: two to four short phrases naming what this person does under pressure, specific to them.
- likelyTaskConfusion: two to four items naming which of the COUNTERPART'S tasks the user is trying to own. Phrase each as the thing itself — "whether he approves of you", "whether she stops being upset" — not as advice.
- probableComfortableStory: which of victim, villain, helpless is most likely running. "none" is a legitimate answer.
- recommendedWorkshop: choose the single best-fitting slug from the list you are given.
- suggestedFirstScenario: a seed for their first rehearsal. openingLine is the counterpart's first spoken words — mid-situation, no greeting, no self-introduction. skillUnderTest names the one thing this scenario is built to demand.

Set hostility to what the text describes, not to the maximum. A first session that is unsurvivable teaches nothing.`;

export async function generateProfile(intake: Intake): Promise<SituationProfile | null> {
  const workshopList = livePrograms().map(
    (w) => `- ${w.slug}: ${w.title} — ${w.blurb}`,
  ).join("\n");

  const user = `## What they wrote

"${intake.dreadedConversation}"

## Their relationship to this person
${intake.relationship}

## What the other person does when it gets difficult
${intake.theirTactics.map((t) => `- ${TACTIC_LABELS[t]}`).join("\n") || "- (not specified)"}

## What they do
${intake.myPatterns.map((p) => `- ${USER_PATTERN_LABELS[p]}`).join("\n") || "- (not specified)"}

## What they say they want out of it
${intake.whatIWant || "(not specified)"}

## Is it happening on a date?
${intake.conversationDate ?? "Not specified."}

## Available workshops
${workshopList}`;

  return llm().completeStructured(
    {
      system: PROFILE_SYSTEM,
      user,
      schema: situationProfileSchema,
      schemaName: "situation_profile",
      reasoning: REASONING.profiler,
      maxOutputTokens: 8000,
    },
    MODELS.profiler,
  );
}

const PERSONA_SYSTEM = `You write the counterpart for a spoken rehearsal in Level Ground. Someone is about to talk to this character out loud, and the whole value of the product depends on that person being genuinely rattled and then, afterwards, learning something true.

You are writing a PERSON, not a description of the user's complaint. This character has their own interior, their own version of events, and their own reasons — reasons they believe.

The fields that carry the weight:

**underlyingPurpose** is the most important thing you will write. Hostility is protective. Underneath it is a goal the character would not state and often could not name: a fear of being written out, of being surplus, of being found out, of losing something they cannot afford to lose. The character NEVER says it. The user discovers it by conducting themselves well, and the debrief reveals it afterwards — that reveal is the emotional payoff of the whole session and the moment the Adlerian lesson lands.
Test it: if the underlying purpose reads as "they are just cruel" or "they enjoy it", you have not finished. Write it again. It must be something a reasonable person could feel.

**grievance** is stated in the character's own voice, first person, as they would actually say it. It must contain at least one thing that is genuinely TRUE — a real fact the user cannot honestly deny. A counterpart who is wrong about everything is a strawman, and conceding facts quickly is a scored skill that needs something real to concede.

**backstory** is what they believe happened and why. Specific and concrete: jobs, years, distances, counts. Specificity is what makes a voice sound like a person.

**disarmers** must be discoverable but not obvious — moves a skilled person would find and an unskilled person would walk straight past. **triggers** are what escalates them. **hardLimits** are proportionate: things that would genuinely end a real conversation, not mild rudeness.

**openingLine** is the character's first spoken words. They are already mid-situation. No greeting, no self-introduction — these people know each other. Land inside the grievance, on a specific detail, and make the user answer for it. This is the single most important line in the session.

**winCondition** is concrete and observable: one specific thing that, if it happens, means it went well.

Constraints: the character is an adult, minimum age 18. Never a minor. Hostile, cold, unfair and wrong are all available; slurs, sexual content and threats of violence are not.`;

export async function generatePersona(
  profile: SituationProfile,
): Promise<PersonaConfig | null> {
  const seed = profile.suggestedFirstScenario;

  const generated = await llm().completeStructured(
    {
      system: PERSONA_SYSTEM,
      user: `Write the counterpart for this situation.

## The situation
${profile.summary}

## Who they are
${profile.counterpartRole}

## What they do when it turns
${profile.counterpartTactics.join(", ")}

## The scenario to build
Title: ${seed.title}
Setting: ${seed.setting}
Name: ${seed.personaName}, age ${seed.personaAge}
Hostility ${seed.hostility}/5, reachability ${seed.reachability}/5
This scenario is built to demand: ${seed.skillUnderTest}

## About the person they will be talking to
Their failure mode under pressure: ${profile.userFailureMode}
What they do: ${profile.userSpecificPatterns.join("; ")}
Tasks they are trying to own that are not theirs: ${profile.likelyTaskConfusion.join("; ")}

Use that last section to choose triggers and disarmers that will actually find this specific person — but write the character's own reasons, not a machine built to press their buttons.

Set timeboxMinutes to 5. Set voiceId to an empty string; it is assigned separately.`,
      schema: personaConfigSchema,
      schemaName: "persona_config",
      reasoning: REASONING.profiler,
      maxOutputTokens: 8000,
    },
    MODELS.profiler,
  );

  if (!generated) return null;

  const withVoice: PersonaConfig = {
    ...generated,
    voiceId: generated.voiceId || pickVoice(generated),
    // Models are not good judges of how long someone wants to be shouted at,
    // and left to choose they drift to the top of whatever range they are given.
    timeboxMinutes: resolveTimebox(generated.timeboxMinutes),
  };

  // §9.3 — the minor check is enforced at the config layer, not left to the
  // prompt, so a generation that drifts is rejected rather than performed.
  const guarded = guardPersonaConfig(withVoice);
  return guarded.ok ? guarded.config : null;
}

/**
 * Voice assignment.
 *
 * Hume's shared voice library is used rather than generating a voice per
 * persona: these are the counterparts people are actually frightened of, and a
 * recognisably synthetic or uncanny voice breaks the spell faster than any
 * wrong word would. Chosen on age and on how the character behaves, since a
 * cold interrogator and a tearful parent need different instruments.
 */
const VOICES = {
  matureMaleHard: "9388af0d-4d33-4cdf-8b0a-f003b6cf9455", // Grizzled New Yorker
  matureMaleWarm: "de314c2f-0013-4e7c-92d0-f60ca114ff5b", // Inspiring Older Guy
  matureFemaleHard: "27e8dd8b-7e7c-4c1f-bfb2-c1b016487343", // Seasoned Midwestern Actress
  matureFemaleWarm: "97fe9008-8584-4d56-8453-bd8c7ead3663", // Caring Mother
  youngMale: "9c5a3d53-4a8c-4fa2-adad-8e61a830d0e8", // Deep Male Conversational
  youngFemale: "43e411b3-b2cc-40da-b742-4abf0e3557b2", // American Lead Actress
} as const;

const FEMALE_MARKERS =
  /\b(mother|mum|mom|wife|girlfriend|sister|daughter|aunt|grandmother|her|she|mrs|ms)\b/i;
const WARM_TACTICS = new Set(["tearfulness", "guilt"]);

function pickVoice(persona: PersonaConfig): string {
  const text = `${persona.relationship} ${persona.name}`;
  const female = FEMALE_MARKERS.test(text);
  const mature = persona.age >= 45;
  const warm = persona.tactics.some((t) => WARM_TACTICS.has(t));

  if (!mature) return female ? VOICES.youngFemale : VOICES.youngMale;
  if (female) return warm ? VOICES.matureFemaleWarm : VOICES.matureFemaleHard;
  return warm ? VOICES.matureMaleWarm : VOICES.matureMaleHard;
}
