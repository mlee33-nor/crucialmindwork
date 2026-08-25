import type {
  PersonaConfig,
  SessionArtifacts,
  SpeechEvent,
  TranscriptChunk,
} from "@/lib/domain";
import type { ProsodyReading } from "@/lib/prosody";

/**
 * The voice seam.
 *
 * §3.1 is right that this is the highest-risk dependency in the build and that
 * it will be swapped at least once, so the interface is written to the
 * *product's* needs rather than to any provider's message names. Anything a
 * provider gives us that the product does not need stays behind this line;
 * anything the product needs that a provider lacks has to be synthesised by
 * the adapter, not leaked to callers as an optional field.
 *
 * Two departures from the sketch in the spec, both load-bearing:
 *
 * 1. `onProsody` exists. The spec's interface has transcript and speech
 *    events, because it assumed a composed pipeline where all you get back is
 *    words and timings. A speech-to-speech provider that measures vocal
 *    expression gives us the inner-game rubric as measurement rather than
 *    inference, and that is too central to hide. Providers that cannot measure
 *    prosody simply never emit it, and the evaluator falls back to text-only
 *    inference — so the interface stays implementable by a plain STT provider.
 *
 * 2. `pause`/`resume` are first-class. §5.3.2 makes pausing a feature rather
 *    than a failure ("this is a gym"), and §9.4 needs to stop a hostile
 *    persona mid-sentence. Both need a real transport-level pause, not a UI
 *    flag that leaves audio arriving in the background.
 */

export type VoiceSessionConfig = PersonaConfig & {
  systemPrompt: string;
  voiceId: string;
  /** Text-only mode (§7, §9) — no mic, no audio out, same persona and scoring. */
  textOnly?: boolean;
  /** Whether the persona may cut the user off. Off unless explicitly enabled. */
  allowInterruptions?: boolean;
};

export type TranscriptCallback = (chunk: TranscriptChunk) => void;
export type SpeechEventCallback = (event: SpeechEvent) => void;
export type ProsodyCallback = (
  reading: ProsodyReading,
  speaker: "user" | "persona",
) => void;
export type ErrorCallback = (error: VoiceError) => void;

export class VoiceError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly fatal: boolean,
  ) {
    super(message);
    this.name = "VoiceError";
  }
}

export type SessionHandle = {
  readonly sessionId: string;
  readonly startedAt: number;
  /** Milliseconds since session start, excluding paused time. */
  elapsedMs(): number;
};

export interface VoiceProvider {
  readonly name: string;
  /** False when the provider cannot measure vocal expression. */
  readonly measuresProsody: boolean;

  startSession(config: VoiceSessionConfig): Promise<SessionHandle>;

  onTranscript(cb: TranscriptCallback): void;
  onSpeechEvent(cb: SpeechEventCallback): void;
  onProsody(cb: ProsodyCallback): void;
  onError(cb: ErrorCallback): void;

  /**
   * Inject an out-of-band instruction the persona acts on but never quotes.
   * Used for live difficulty changes and, in §9.4, for standing the character
   * down. Distinct from `say()`, which puts words in the persona's mouth.
   */
  injectSystemMessage(message: string): Promise<void>;

  /** Speak a specific line in the persona's voice, bypassing the model. */
  say(text: string): Promise<void>;

  /** Text-only path: submit a user turn without audio. */
  sendUserText(text: string): Promise<void>;

  /** Stop the persona speaking immediately. Used for barge-in and stand-down. */
  interrupt(): Promise<void>;

  pause(): Promise<void>;
  resume(): Promise<void>;

  endSession(reason?: SessionArtifacts["endedBy"]): Promise<SessionArtifacts>;
}
