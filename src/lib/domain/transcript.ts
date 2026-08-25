import { z } from "zod";

export const speakerSchema = z.enum(["user", "persona"]);
export type Speaker = z.infer<typeof speakerSchema>;

/**
 * One chunk of speech. Interim chunks are replaced in place as recognition
 * settles; only `final: true` chunks are persisted or sent to the evaluator.
 *
 * `startMs`/`endMs` are milliseconds from session start, not wall-clock — the
 * debrief timeline and the composure-under-fire metric both need a stable
 * origin, and wall-clock drifts across a pause.
 */
export const transcriptChunkSchema = z.object({
  id: z.string(),
  speaker: speakerSchema,
  text: z.string(),
  startMs: z.number(),
  endMs: z.number(),
  final: z.boolean(),
});
export type TranscriptChunk = z.infer<typeof transcriptChunkSchema>;

/**
 * Turn-level events the UI and the evaluator both consume.
 *
 * `barge-in` fires when the user talks over the persona; `interrupted-user`
 * when the persona cuts in. Both are scored — talking over someone and being
 * talked over are different signals, and the rubric treats them differently.
 */
export const speechEventSchema = z.object({
  type: z.enum([
    "user-speech-start",
    "user-speech-end",
    "persona-speech-start",
    "persona-speech-end",
    "barge-in",
    "interrupted-user",
    "silence",
    "turn-boundary",
  ]),
  atMs: z.number(),
  speaker: speakerSchema.nullable(),
  detail: z.string().nullable(),
});
export type SpeechEvent = z.infer<typeof speechEventSchema>;

export const sessionArtifactsSchema = z.object({
  transcript: z.array(transcriptChunkSchema),
  events: z.array(speechEventSchema),
  audioUrl: z.string().nullable(),
  startedAt: z.string(),
  endedAt: z.string(),
  durationMs: z.number(),
  endedBy: z.enum(["user", "timebox", "hard-limit", "safety", "error"]),
});
export type SessionArtifacts = z.infer<typeof sessionArtifactsSchema>;

export const difficultySchema = z.enum(["assisted", "live", "unassisted"]);
export type Difficulty = z.infer<typeof difficultySchema>;

/** Collapse chunks into speaker turns — the form the evaluator reads. */
export function toTurns(
  chunks: TranscriptChunk[],
): Array<{ speaker: Speaker; text: string; startMs: number; endMs: number }> {
  const turns: Array<{ speaker: Speaker; text: string; startMs: number; endMs: number }> = [];
  for (const chunk of chunks) {
    if (!chunk.final || !chunk.text.trim()) continue;
    const last = turns[turns.length - 1];
    if (last && last.speaker === chunk.speaker) {
      last.text = `${last.text} ${chunk.text}`.trim();
      last.endMs = chunk.endMs;
    } else {
      turns.push({
        speaker: chunk.speaker,
        text: chunk.text.trim(),
        startMs: chunk.startMs,
        endMs: chunk.endMs,
      });
    }
  }
  return turns;
}

/** Render a transcript for a model prompt, with timestamps the evaluator cites. */
export function formatTranscript(chunks: TranscriptChunk[], personaName: string): string {
  return toTurns(chunks)
    .map((turn) => {
      const stamp = formatStamp(turn.startMs);
      const who = turn.speaker === "user" ? "THEM" : personaName.toUpperCase();
      return `[${stamp}] ${who}: ${turn.text}`;
    })
    .join("\n");
}

export function formatStamp(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
