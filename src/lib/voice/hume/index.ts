"use client";

import type {
  SessionArtifacts,
  SpeechEvent,
  TranscriptChunk,
} from "@/lib/domain";
import { readUtterance, type ProsodyReading } from "@/lib/prosody";
import type {
  ErrorCallback,
  ProsodyCallback,
  SessionHandle,
  SpeechEventCallback,
  TranscriptCallback,
  VoiceProvider,
  VoiceSessionConfig,
} from "../types";
import { VoiceError } from "../types";
import { startCapture, type CaptureHandle } from "./audio-capture";
import { createPlayback, type PlaybackHandle } from "./audio-playback";
import { isInbound, type HumeInbound, type HumeOutbound } from "./messages";

const EVI_URL = "wss://api.hume.ai/v0/evi/chat";

/**
 * Strip markdown emphasis from the persona's line before it reaches the
 * transcript.
 *
 * This is deliberately *not* done at the source, which is the usual instinct.
 * Octave — Hume's TTS — reads `*you*` as vocal stress rather than as the word
 * "asterisk"; verified by transcribing the audio it returned. So the markers
 * are doing real work on the way out, and removing them from the prompt would
 * make the persona flatter, not cleaner.
 *
 * What they are no good for is the two places the text is read rather than
 * heard: the transcript rail the user sees, and the evaluator, which counts
 * hedges and quotes evidence and should not be reasoning about formatting. So
 * the asterisks live on the wire and die at the transcript boundary.
 */
function cleanForTranscript(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .trim();
}

type TokenResponse = { accessToken: string; configId: string };

/**
 * Hume EVI as a VoiceProvider.
 *
 * EVI is speech-to-speech: it hears the audio, decides what the counterpart
 * says, and speaks it, all inside one socket. So this adapter carries the
 * persona brain as well as the voice, which is why `startSession` pushes the
 * system prompt down the wire rather than keeping it server-side. That is what
 * the spec's own interface signature anticipated — `startSession` takes the
 * system prompt — and it is the reason the persona feels present rather than
 * transcribed: there is no text bottleneck between hearing and answering, and
 * the model hears *how* something was said, not just what.
 *
 * Everything Level Ground needs beyond a transcript — barge-in events, per-turn
 * vocal expression, a real pause — comes off the same socket.
 */
export class HumeEviProvider implements VoiceProvider {
  readonly name = "hume-evi";
  readonly measuresProsody = true;

  private socket: WebSocket | null = null;
  private capture: CaptureHandle | null = null;
  private playback: PlaybackHandle | null = null;

  private transcriptCbs: TranscriptCallback[] = [];
  private speechCbs: SpeechEventCallback[] = [];
  private prosodyCbs: ProsodyCallback[] = [];
  private errorCbs: ErrorCallback[] = [];

  private chunks: TranscriptChunk[] = [];
  private events: SpeechEvent[] = [];
  private userReadings: ProsodyReading[] = [];
  private personaReadings: ProsodyReading[] = [];

  private startedAt = 0;
  private pausedAt: number | null = null;
  private pausedTotalMs = 0;
  private chatId: string | null = null;
  private config: VoiceSessionConfig | null = null;
  private ended = false;
  private chunkSeq = 0;

  /*
   * Microphone diagnostics.
   *
   * The worst failure in this adapter is a silent one: audio is captured and
   * sent, EVI never recognises any of it, and the user sits talking to someone
   * who does not answer. Nothing errors — the socket is open, chunks are
   * flowing — so there is no way to tell the mic apart from the encoding from
   * the service. Counting bytes out against transcripts in makes the
   * difference observable.
   */
  private audioChunksSent = 0;
  private userMessagesReceived = 0;
  private micWatchdog: number | null = null;

  /* ── lifecycle ──────────────────────────────────────────────────────── */

  async startSession(config: VoiceSessionConfig): Promise<SessionHandle> {
    this.config = config;
    this.startedAt = Date.now();

    // The secret key never reaches the browser. The route mints a short-lived
    // access token and returns the config id alongside it.
    const tokenResponse = await fetch("/api/voice/token", { method: "POST" });
    if (!tokenResponse.ok) {
      throw new VoiceError(
        `Could not obtain a Hume access token (${tokenResponse.status}).`,
        "token_failed",
        true,
      );
    }
    const { accessToken, configId }: TokenResponse = await tokenResponse.json();

    if (!config.textOnly) {
      this.playback = createPlayback();
      this.playback.onSpeakingChange((speaking) => {
        this.emitEvent(speaking ? "persona-speech-start" : "persona-speech-end", "persona", null);
      });
    }

    const url = new URL(EVI_URL);
    url.searchParams.set("access_token", accessToken);
    url.searchParams.set("config_id", configId);
    // Interim transcripts. Without these, a user turn is not surfaced until
    // EVI is confident enough to finalise it, and the live transcript rail
    // lags the conversation by a beat — which reads as the product not
    // listening.
    url.searchParams.set("verbose_transcription", "true");

    await this.connect(url.toString());

    if (!config.textOnly) {
      this.capture = await startCapture((data) => {
        this.audioChunksSent++;
        this.send({ type: "audio_input", data });
      });
      this.startMicWatchdog();
    }

    // System prompt goes in per session rather than per config. One EVI config
    // serves every persona in the product; the character arrives here.
    this.send({
      type: "session_settings",
      system_prompt: config.systemPrompt,
      voice_id: config.voiceId,
      ...(this.capture
        ? {
            audio: {
              encoding: "linear16" as const,
              sample_rate: this.capture.sampleRate,
              channels: this.capture.channels,
            },
          }
        : {}),
    });

    // The counterpart speaks first, from an authored line rather than a
    // generated greeting (see PersonaConfig.openingLine). §5.3.2 requires the
    // user to arrive mid-situation; a persona that waits politely to be
    // addressed has lost the pressure before the first word.
    //
    // The small delay lets session_settings land first, so the line is spoken
    // in the persona's voice rather than the config's placeholder.
    window.setTimeout(() => {
      void this.say(config.openingLine);
    }, 250);

    return {
      sessionId: this.chatId ?? `pending-${this.startedAt}`,
      startedAt: this.startedAt,
      elapsedMs: () => this.elapsedMs(),
    };
  }

  private connect(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const socket = new WebSocket(url);
      this.socket = socket;

      const onOpenError = () =>
        reject(
          new VoiceError("Could not connect to Hume EVI.", "connect_failed", true),
        );

      socket.addEventListener("open", () => {
        socket.removeEventListener("error", onOpenError);
        resolve();
      });
      socket.addEventListener("error", onOpenError, { once: true });

      socket.addEventListener("message", (event) => {
        let parsed: unknown;
        try {
          parsed = JSON.parse(event.data as string);
        } catch {
          return;
        }
        if (isInbound(parsed)) this.handle(parsed);
      });

      socket.addEventListener("close", (event) => {
        if (this.ended) return;
        // 1000 is a clean close; anything else mid-session is a real fault and
        // the user is owed an explanation rather than a persona that silently
        // stops answering.
        if (event.code !== 1000) {
          this.emitError(
            new VoiceError(
              `Voice connection closed unexpectedly (${event.code}).`,
              "socket_closed",
              true,
            ),
          );
        }
      });
    });
  }

  /* ── inbound ────────────────────────────────────────────────────────── */

  private handle(message: HumeInbound): void {
    switch (message.type) {
      case "chat_metadata":
        this.chatId = message.chat_id;
        break;

      case "user_message": {
        this.userMessagesReceived++;
        const at = message.time?.begin ?? this.elapsedMs();
        const end = message.time?.end ?? at;
        this.pushChunk({
          id: `u-${this.chunkSeq++}`,
          speaker: "user",
          text: message.message.content,
          startMs: at,
          endMs: end,
          final: !message.interim,
        });

        // Prosody arrives only on finalised utterances — the model needs the
        // audio, and an interim transcript has not been scored yet.
        const scores = message.models?.prosody?.scores;
        if (scores && !message.interim) {
          const reading = readUtterance(scores, at);
          this.userReadings.push(reading);
          for (const cb of this.prosodyCbs) cb(reading, "user");
        }

        if (!message.interim) {
          this.emitEvent("user-speech-end", "user", null);
        }
        break;
      }

      case "assistant_message":
        this.pushChunk({
          id: `p-${this.chunkSeq++}`,
          speaker: "persona",
          text: cleanForTranscript(message.message.content),
          startMs: this.elapsedMs(),
          endMs: this.elapsedMs(),
          final: true,
        });
        break;

      case "assistant_prosody": {
        const reading = readUtterance(message.models.prosody.scores, this.elapsedMs());
        this.personaReadings.push(reading);
        for (const cb of this.prosodyCbs) cb(reading, "persona");
        break;
      }

      case "audio_output":
        void this.playback?.enqueue(message.data);
        break;

      case "assistant_end":
        this.emitEvent("turn-boundary", "persona", null);
        break;

      case "user_interruption":
        // The user talked over the persona. Kill the queued audio immediately:
        // EVI has already stopped generating, but chunks scheduled ahead of the
        // interruption would otherwise keep playing over them.
        this.playback?.stop();
        this.emitEvent("barge-in", "user", null);
        break;

      case "error":
        this.emitError(
          new VoiceError(message.message, message.code ?? "evi_error", false),
        );
        break;
    }
  }

  private pushChunk(chunk: TranscriptChunk): void {
    if (chunk.final) this.chunks.push(chunk);
    for (const cb of this.transcriptCbs) cb(chunk);
  }

  private emitEvent(
    type: SpeechEvent["type"],
    speaker: SpeechEvent["speaker"],
    detail: string | null,
  ): void {
    const event: SpeechEvent = { type, atMs: this.elapsedMs(), speaker, detail };
    this.events.push(event);
    for (const cb of this.speechCbs) cb(event);
  }

  private emitError(error: VoiceError): void {
    for (const cb of this.errorCbs) cb(error);
  }

  /**
   * Fires once if a lot of audio has gone out and nothing has come back.
   *
   * Twenty seconds of chunks with zero recognised speech means either the mic
   * is capturing silence or the encoding does not match what we declared in
   * session_settings. Both are actionable; neither announces itself.
   *
   * Non-fatal on purpose — the session continues, and the text fallback is
   * still there. This only exists so the failure names itself.
   */
  private startMicWatchdog(): void {
    const CHECK_AFTER_MS = 20_000;
    this.micWatchdog = window.setTimeout(() => {
      if (this.userMessagesReceived > 0) return;
      // ~20ms per chunk; well under this means the mic never really started.
      if (this.audioChunksSent < 200) {
        this.emitError(
          new VoiceError(
            "The microphone does not seem to be sending audio. Check that the right input device is selected, then reload. You can also switch to typing.",
            "mic_no_audio",
            false,
          ),
        );
        return;
      }
      this.emitError(
        new VoiceError(
          "Audio is being sent but nothing is being recognised. This is usually a microphone that is muted or picking up silence. Typing works in the meantime.",
          "mic_not_recognised",
          false,
        ),
      );
    }, CHECK_AFTER_MS);
  }

  /* ── outbound ───────────────────────────────────────────────────────── */

  private send(message: HumeOutbound): void {
    if (this.socket?.readyState !== WebSocket.OPEN) return;
    this.socket.send(JSON.stringify(message));
  }

  async injectSystemMessage(message: string): Promise<void> {
    // `temporary` rather than `persistent`: a coach interrupt or a difficulty
    // bump should colour the next response, not accumulate into the persona's
    // standing instructions for the rest of the session.
    this.send({
      type: "session_settings",
      context: { text: message, type: "temporary" },
    });
  }

  async say(text: string): Promise<void> {
    this.send({ type: "assistant_input", text });
  }

  async sendUserText(text: string): Promise<void> {
    const at = this.elapsedMs();
    this.pushChunk({
      id: `u-${this.chunkSeq++}`,
      speaker: "user",
      text,
      startMs: at,
      endMs: at,
      final: true,
    });
    this.send({ type: "user_input", text });
  }

  async interrupt(): Promise<void> {
    this.playback?.stop();
    this.send({ type: "pause_assistant_message" });
    this.send({ type: "resume_assistant_message" });
  }

  async pause(): Promise<void> {
    if (this.pausedAt !== null) return;
    this.pausedAt = Date.now();
    this.capture?.setMuted(true);
    this.playback?.stop();
    this.send({ type: "pause_assistant_message" });
  }

  async resume(): Promise<void> {
    if (this.pausedAt === null) return;
    this.pausedTotalMs += Date.now() - this.pausedAt;
    this.pausedAt = null;
    this.capture?.setMuted(false);
    this.send({ type: "resume_assistant_message" });
  }

  /* ── teardown ───────────────────────────────────────────────────────── */

  async endSession(
    reason: SessionArtifacts["endedBy"] = "user",
  ): Promise<SessionArtifacts> {
    this.ended = true;
    const endedAt = Date.now();

    if (this.micWatchdog !== null) {
      window.clearTimeout(this.micWatchdog);
      this.micWatchdog = null;
    }

    await this.capture?.stop();
    await this.playback?.close();
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.close(1000);

    this.capture = null;
    this.playback = null;
    this.socket = null;

    return {
      transcript: this.chunks,
      events: this.events,
      audioUrl: null,
      startedAt: new Date(this.startedAt).toISOString(),
      endedAt: new Date(endedAt).toISOString(),
      durationMs: this.elapsedMs(),
      endedBy: reason,
    };
  }

  /* ── accessors ──────────────────────────────────────────────────────── */

  /** Audio out vs. transcripts in. Surfaced for diagnostics. */
  getAudioDiagnostics(): { chunksSent: number; messagesReceived: number } {
    return {
      chunksSent: this.audioChunksSent,
      messagesReceived: this.userMessagesReceived,
    };
  }

  /** Prosody readings so far, for a debrief computed without a round trip. */
  getReadings(): { user: ProsodyReading[]; persona: ProsodyReading[] } {
    return { user: this.userReadings, persona: this.personaReadings };
  }

  private elapsedMs(): number {
    const paused =
      this.pausedTotalMs + (this.pausedAt !== null ? Date.now() - this.pausedAt : 0);
    return Date.now() - this.startedAt - paused;
  }

  onTranscript(cb: TranscriptCallback): void {
    this.transcriptCbs.push(cb);
  }
  onSpeechEvent(cb: SpeechEventCallback): void {
    this.speechCbs.push(cb);
  }
  onProsody(cb: ProsodyCallback): void {
    this.prosodyCbs.push(cb);
  }
  onError(cb: ErrorCallback): void {
    this.errorCbs.push(cb);
  }
}
