import "server-only";

import { z } from "zod";

import {
  DIMENSION_CRITERIA,
  dimensionSchema,
  evaluationSchema,
  formatStamp,
  formatTranscript,
  toTurns,
  type Dimension,
  type Evaluation,
  type PersonaConfig,
  type TranscriptChunk,
} from "@/lib/domain";
import { llm, MODELS, REASONING } from "@/lib/llm";
import { summarise, type ProsodyReading, type ProsodySummary } from "@/lib/prosody";

/**
 * The silent evaluator (§5.3.4).
 *
 * Runs once at session end rather than every N turns. That is the spec's own
 * recommendation for cost and latency, and it is also better analysis: several
 * rubric dimensions — did they step out to pattern on the *third* repetition,
 * did composure hold at the session's hottest moment — cannot be judged from a
 * window, only from the whole shape of the conversation.
 *
 * The model is given three things: the transcript, the persona's hidden
 * configuration, and the vocal prosody track. The third is what makes the
 * inner-game half of the rubric a measurement instead of a guess, and the
 * second is what lets the evaluator answer the question the debrief is built
 * around — did this person's conduct actually reach the thing underneath the
 * hostility?
 */

/**
 * The scoring schema, minus the fields computed rather than judged.
 *
 * The inner-game metrics that prosody measures directly are not asked of the
 * model at all — approval-seeking, warmth, verticality direction and the
 * composure samples are computed from the vocal track and merged in
 * afterwards. Asking a language model to re-estimate, from a transcript, a
 * number that was already measured from the voice would be strictly worse and
 * would quietly invite it to disagree with the instrument.
 */
const judgedSchema = evaluationSchema
  .omit({ innerGameMetrics: true })
  .extend({
    taskConfusionEvents: z
      .number()
      .int()
      .min(0)
      .describe("Count of moments the user tried to control what was not theirs."),
  });

type Judged = z.infer<typeof judgedSchema>;

function buildSystem(): string {
  const criteria = (Object.entries(DIMENSION_CRITERIA) as Array<[Dimension, string]>)
    .map(([dimension, text]) => `### ${dimension}\n${text}`)
    .join("\n\n");

  return `You are the evaluator for Level Ground, a training product for difficult conversations. You read a finished rehearsal transcript and score the USER — never the counterpart — against a fixed rubric.

The user was talking to a deliberately hostile simulated counterpart. Being on the receiving end of unfairness is the exercise, not a failing. Score conduct, not comfort.

## How to score

Every dimension gets a 0-100 score, a rationale, and an honest \`opportunityPresent\` flag. Set \`opportunityPresent: false\` when the session never gave them a chance to show that skill — a conversation where the counterpart never misread them offers no opportunity to contrast — and score it 0. A dimension marked absent is not held against the user anywhere downstream, so use it rather than inventing a score.

Five dimensions are INVERTED: approval_seeking, task_confusion, verticality, over_explanation, detachment_as_contempt. For these, the number is the incidence of the thing, so LOWER IS BETTER. Do not flip them to be encouraging.

## The rubric

${criteria}

## Flagged moments

Return between three and eight. §5.3.5 renders the two costliest and the single best, so you must supply at least one \`gain\`. Each needs:
- \`atMs\`: the timestamp of the user turn, taken from the transcript markers.
- \`quote\`: verbatim from the transcript. Never paraphrase into this field.
- \`whatItCost\`: concretely what it bought or lost, in this conversation.
- \`rewrite\`: a better line for that exact moment, IN THE USER'S OWN REGISTER. Match their vocabulary and rhythm. If they speak plainly, the rewrite is plain. This is a demonstration that a better line was available to them, not a script to memorise, and a rewrite that sounds like a therapist or like a different person is a failed rewrite.

## reachedUnderlyingPurpose

You are told the counterpart's hidden purpose — the protective goal underneath the hostility, which the counterpart never states. Judge whether the user's CONDUCT actually moved them toward showing it. Not whether the user guessed it out loud, and not whether they said the right technique words. Did the counterpart soften, drop a defence, or say one true thing? If not, this is false, and that is a normal outcome for a first attempt.

## Tone

The headline is one sentence, specific to this conversation, and true. The whole product is built to tell someone something accurate they had not noticed. Do not flatter, do not soften a real finding, and do not manufacture a problem where the session went well.

The prescription names one drill, one essay topic, and one concrete variable to change on a rerun.`;
}

function buildUser(
  persona: PersonaConfig,
  chunks: TranscriptChunk[],
  prosody: ProsodySummary,
  userReadings: ProsodyReading[],
): string {
  const turns = toTurns(chunks);
  const userTurns = turns.filter((t) => t.speaker === "user");

  // Text-side composure signals. These are the §5.3.4 proxies — turn length
  // and latency — kept alongside the vocal measurements rather than replaced
  // by them, because a transcript shows over-explanation more plainly than a
  // voice does.
  const wordCounts = userTurns.map((t) => t.text.split(/\s+/).length);
  const latencies: number[] = [];
  for (let i = 0; i < turns.length - 1; i++) {
    const current = turns[i];
    const next = turns[i + 1];
    if (current?.speaker === "persona" && next?.speaker === "user") {
      latencies.push(next.startMs - current.endMs);
    }
  }

  const prosodyTrack = userReadings
    .map(
      (r) =>
        `  ${formatStamp(r.atMs)}  deference ${pct(r.deference)}  composed ${pct(
          r.composed,
        )}  strained ${pct(r.strained)}  warm ${pct(r.warm)}  contempt ${pct(
          r.contemptuous,
        )}  dominant: ${r.dominant ?? "—"}`,
    )
    .join("\n");

  return `# The counterpart (hidden from the user during the session)

Name: ${persona.name}, ${persona.age}, ${persona.relationship}
Hostility ${persona.hostility}/5 · Reachability ${persona.reachability}/5
Tactics: ${persona.tactics.join(", ")}

Their stated grievance: "${persona.grievance}"

THEIR HIDDEN PURPOSE — never said aloud in the session:
${persona.underlyingPurpose}

What genuinely reaches them:
${persona.disarmers.map((d) => `- ${d}`).join("\n") || "- (none specified)"}

What the session was for: ${persona.winCondition}

# Transcript

THEM = the user you are scoring. ${persona.name.toUpperCase()} = the counterpart.

${formatTranscript(chunks, persona.name)}

# Measured signals

The user's voice was analysed for emotional expression on every scored turn.
These are measurements, not inferences — treat them as evidence and weigh them
against what the transcript shows. A person can sound anxious and still conduct
themselves impeccably; anxiety is not a failing and must not be scored as one.

Vocal track (0-100 per cluster):
${prosodyTrack || "  (no vocal measurements — this was a text-only session)"}

Session summary:
- Approval-seeking index: ${prosody.approvalSeekingIndex}
- Warmth: ${prosody.warmthScore}
- Verticality direction: ${prosody.verticalityDirection}
- Composure at baseline vs. under fire: ${pct(prosody.baseline.composed)} → ${pct(
    prosody.underFire.composed,
  )} composed, ${pct(prosody.baseline.strained)} → ${pct(
    prosody.underFire.strained,
  )} strained (delta ${prosody.composureDelta})
- Detachment-as-contempt flag: ${prosody.detachmentAsContemptFlag}
- The counterpart was hottest at: ${
    prosody.hotMomentsMs.map(formatStamp).join(", ") || "—"
  }

Text-side signals:
- User turns: ${userTurns.length}
- Turn length in words: ${wordCounts.join(", ") || "—"}
- Response latency after the counterpart spoke (ms): ${latencies.join(", ") || "—"}

Score the user now.`;
}

function pct(value: number): number {
  return Math.round(Math.max(0, Math.min(1, value)) * 100);
}

export type EvaluateInput = {
  persona: PersonaConfig;
  chunks: TranscriptChunk[];
  userReadings: ProsodyReading[];
  personaReadings: ProsodyReading[];
};

export async function evaluateSession(
  input: EvaluateInput,
): Promise<{ evaluation: Evaluation; model: string } | null> {
  const { persona, chunks, userReadings, personaReadings } = input;

  const turns = toTurns(chunks);
  // A session with almost nothing in it produces confident nonsense if scored.
  // Better to return nothing and let the debrief say so plainly.
  if (turns.filter((t) => t.speaker === "user").length < 2) return null;

  const prosody = summarise(userReadings, personaReadings);

  const judged = await llm().completeStructured(
    {
      system: buildSystem(),
      user: buildUser(persona, chunks, prosody, userReadings),
      schema: judgedSchema,
      schemaName: "session_evaluation",
      reasoning: REASONING.evaluator,
      maxOutputTokens: 16000,
    },
    MODELS.evaluator,
  );
  if (!judged) return null;

  return {
    evaluation: merge(judged, prosody),
    model: MODELS.evaluator,
  };
}

/**
 * Fuse the judged rubric with the measured vocal metrics.
 *
 * Where the two overlap, the instrument wins: approval-seeking, warmth,
 * verticality direction and the composure samples come from the voice. The
 * model's job was the things only a reader can do — quoting evidence, judging
 * whether a paraphrase was at full strength, writing the rewrite.
 */
function merge(judged: Judged, prosody: ProsodySummary): Evaluation {
  const { taskConfusionEvents, ...rest } = judged;

  const scores = rest.dimensionScores.map((score) => {
    if (score.dimension === "approval_seeking") {
      return {
        ...score,
        score: prosody.approvalSeekingIndex,
        rationale: `${score.rationale} (Measured from vocal expression across ${prosody.sampleCount} scored turns.)`,
      };
    }
    if (score.dimension === "detachment_as_contempt") {
      return {
        ...score,
        score: prosody.detachmentAsContemptFlag ? Math.max(score.score, 60) : score.score,
      };
    }
    return score;
  });

  return {
    ...rest,
    dimensionScores: scores,
    innerGameMetrics: {
      approvalSeekingIndex: prosody.approvalSeekingIndex,
      taskConfusionEvents,
      verticalityDirection: prosody.verticalityDirection,
      composureBaseline: {
        medianLatencyMs: 0,
        medianTurnWords: 0,
        hedgeRate: Math.round(prosody.baseline.deference * 100) / 100,
      },
      composureUnderFire: {
        medianLatencyMs: 0,
        medianTurnWords: 0,
        hedgeRate: Math.round(prosody.underFire.deference * 100) / 100,
      },
      warmthScore: prosody.warmthScore,
      detachmentAsContemptFlag: prosody.detachmentAsContemptFlag,
    },
  };
}

/** The three moments §5.3.5 renders: the two costliest, and the single best. */
export function threeMomentsThatMattered(evaluation: Evaluation) {
  const costs = evaluation.flaggedMoments
    .filter((m) => m.valence === "cost")
    .sort((a, b) => a.atMs - b.atMs);
  const gains = evaluation.flaggedMoments.filter((m) => m.valence === "gain");
  return {
    costliest: costs.slice(0, 2),
    best: gains[0] ?? null,
  };
}

export { dimensionSchema };
