/**
 * Microphone capture, PCM Linear 16, streamed continuously.
 *
 * EVI wants a continuous stream rather than utterances — it does its own
 * endpointing, and it needs to hear the user start talking over the persona in
 * order to fire `user_interruption`. That means the mic stays open while the
 * persona is speaking, which in turn means echo is a real concern: without
 * suppression, the persona hears itself through the user's speakers and
 * interrupts itself. Browser echo cancellation handles this, so it is
 * requested explicitly rather than left to the default.
 */

const WORKLET_SOURCE = `
class CaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    // ~20ms at 48kHz. Small enough that barge-in feels immediate, large
    // enough that we are not posting a message every 2.6ms.
    this.target = 960;
    this.buffer = new Float32Array(this.target);
    this.filled = 0;
  }

  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (!channel) return true;

    let read = 0;
    while (read < channel.length) {
      const room = this.target - this.filled;
      const take = Math.min(room, channel.length - read);
      this.buffer.set(channel.subarray(read, read + take), this.filled);
      this.filled += take;
      read += take;

      if (this.filled === this.target) {
        this.port.postMessage(this.buffer.slice(0));
        this.filled = 0;
      }
    }
    return true;
  }
}
registerProcessor("capture-processor", CaptureProcessor);
`;

function floatToPcm16Base64(samples: Float32Array): string {
  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    // Clamp before scaling: values outside [-1, 1] wrap catastrophically when
    // truncated into Int16 and arrive as a burst of noise.
    const s = Math.max(-1, Math.min(1, samples[i] ?? 0));
    pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }

  const bytes = new Uint8Array(pcm.buffer);
  let binary = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

export type CaptureHandle = {
  sampleRate: number;
  channels: number;
  /** Stop sending audio without tearing down the mic. Used by pause(). */
  setMuted(muted: boolean): void;
  stop(): Promise<void>;
};

export async function startCapture(
  onChunk: (base64: string) => void,
): Promise<CaptureHandle> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      channelCount: 1,
    },
  });

  // Take whatever rate the device gives us and report it to EVI, rather than
  // requesting a rate and hoping. Browsers silently ignore unsupported rates,
  // and a mismatch here does not error — it just makes everyone sound wrong.
  const context = new AudioContext();
  const sampleRate = context.sampleRate;

  const blob = new Blob([WORKLET_SOURCE], { type: "application/javascript" });
  const url = URL.createObjectURL(blob);
  try {
    await context.audioWorklet.addModule(url);
  } finally {
    URL.revokeObjectURL(url);
  }

  const source = context.createMediaStreamSource(stream);
  const worklet = new AudioWorkletNode(context, "capture-processor");

  let muted = false;
  worklet.port.onmessage = (event: MessageEvent<Float32Array>) => {
    if (muted) return;
    onChunk(floatToPcm16Base64(event.data));
  };

  source.connect(worklet);
  // The worklet emits no audio, but an AudioWorkletNode with no destination
  // is not guaranteed to be pulled by the graph. A zero-gain path to the
  // destination keeps it scheduled without making a sound.
  const silent = context.createGain();
  silent.gain.value = 0;
  worklet.connect(silent).connect(context.destination);

  return {
    sampleRate,
    channels: 1,
    setMuted(next: boolean) {
      muted = next;
    },
    async stop() {
      worklet.port.onmessage = null;
      worklet.disconnect();
      source.disconnect();
      silent.disconnect();
      for (const track of stream.getTracks()) track.stop();
      await context.close();
    },
  };
}
