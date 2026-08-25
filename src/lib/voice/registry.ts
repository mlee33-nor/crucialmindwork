"use client";

import { HumeEviProvider } from "./hume";
import type { VoiceProvider } from "./types";

/**
 * Provider selection.
 *
 * One entry today. The registry exists anyway because §3.1 is explicit that
 * this dependency will be swapped, and the cost of the seam is a file that
 * makes the swap a one-line change instead of a refactor of every caller.
 */
const PROVIDERS: Record<string, () => VoiceProvider> = {
  "hume-evi": () => new HumeEviProvider(),
};

export const DEFAULT_PROVIDER = "hume-evi";

export function createVoiceProvider(name?: string): VoiceProvider {
  const key =
    name ?? process.env.NEXT_PUBLIC_VOICE_PROVIDER ?? DEFAULT_PROVIDER;
  const factory = PROVIDERS[key];
  if (!factory) {
    throw new Error(
      `Unknown voice provider "${key}". Available: ${Object.keys(PROVIDERS).join(", ")}`,
    );
  }
  return factory();
}

export { HumeEviProvider };
export type { VoiceProvider } from "./types";
