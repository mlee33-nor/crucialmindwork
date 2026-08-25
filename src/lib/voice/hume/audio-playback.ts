/**
 * Persona audio playback.
 *
 * EVI streams the reply as a sequence of base64 WAV chunks. Two properties
 * matter and they pull against each other:
 *
 *   Gapless — a persona that clicks or pauses between chunks stops sounding
 *   like a person immediately. Chunks are therefore scheduled against the
 *   AudioContext clock rather than played on `ended` callbacks, which are
 *   subject to main-thread jitter.
 *
 *   Instantly killable — barge-in and the §9.4 stand-down both need the voice
 *   to stop mid-word. Anything already handed to the audio hardware cannot be
 *   recalled, so scheduling runs only a short distance ahead: far enough to be
 *   gapless, near enough that `stop()` is perceived as immediate.
 */

export type PlaybackHandle = {
  enqueue(base64Wav: string): Promise<void>;
  /** Cut the persona off. Everything queued is discarded. */
  stop(): void;
  /** True while audio is scheduled or playing. */
  isSpeaking(): boolean;
  onSpeakingChange(cb: (speaking: boolean) => void): void;
  setVolume(volume: number): void;
  close(): Promise<void>;
};

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

export function createPlayback(): PlaybackHandle {
  const context = new AudioContext();
  const gain = context.createGain();
  gain.connect(context.destination);

  let sources: AudioBufferSourceNode[] = [];
  let nextStartAt = 0;
  let speaking = false;
  let generation = 0;
  let speakingCb: ((speaking: boolean) => void) | null = null;

  function setSpeaking(next: boolean) {
    if (speaking === next) return;
    speaking = next;
    speakingCb?.(next);
  }

  return {
    async enqueue(base64Wav: string) {
      const mine = generation;
      let buffer: AudioBuffer;
      try {
        buffer = await context.decodeAudioData(base64ToArrayBuffer(base64Wav));
      } catch {
        // A malformed chunk should drop a syllable, not end the conversation.
        return;
      }
      // A stop() landing while we were decoding invalidates this chunk. Without
      // this check the persona resumes talking after being cut off, which reads
      // as the product ignoring the user.
      if (mine !== generation) return;

      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(gain);

      // Never schedule in the past: if the queue has drained, restart from now
      // plus a small lead so the first chunk is not clipped by scheduling
      // latency.
      const now = context.currentTime;
      const startAt = Math.max(now + 0.02, nextStartAt);
      source.start(startAt);
      nextStartAt = startAt + buffer.duration;

      sources.push(source);
      setSpeaking(true);

      source.onended = () => {
        sources = sources.filter((s) => s !== source);
        if (!sources.length) {
          setSpeaking(false);
          nextStartAt = 0;
        }
      };
    },

    stop() {
      generation++;
      for (const source of sources) {
        source.onended = null;
        try {
          source.stop();
        } catch {
          // Already finished. Nothing to do.
        }
      }
      sources = [];
      nextStartAt = 0;
      setSpeaking(false);
    },

    isSpeaking: () => speaking,

    onSpeakingChange(cb) {
      speakingCb = cb;
    },

    setVolume(volume: number) {
      gain.gain.value = Math.max(0, Math.min(1, volume));
    },

    async close() {
      this.stop();
      await context.close();
    },
  };
}
