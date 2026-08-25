import "server-only";

import OpenAI from "openai";
import { z } from "zod";
import { zodTextFormat } from "openai/helpers/zod";

import { AnthropicProvider } from "./anthropic";

/**
 * The text-LLM seam.
 *
 * Hume EVI owns the persona: it hears audio, decides what the counterpart
 * says, and speaks it, all inside one WebSocket. That is the hot path and it
 * does not come through here.
 *
 * This module is for the three jobs Hume does not do, all of them off the hot
 * path or adjacent to it:
 *
 *   1. The evaluator — reads a finished transcript plus its prosody track
 *      against the 16-dimension rubric.
 *   2. Crisis triage — one classification per user turn, concurrent with the
 *      persona's reply rather than in front of it.
 *   3. Situation profiling — turns intake prose into a SituationProfile.
 *
 * It is an interface with one implementation on purpose. §3 of the spec calls
 * for Claude here, and the same three calls run against `claude-opus-5` by
 * swapping the implementation below — the callers ask for `complete()` and
 * `completeStructured()` and know nothing about the provider. The reason it is
 * OpenAI today is simply which key exists.
 */

export type Reasoning = "minimal" | "low" | "medium" | "high";

export interface StructuredRequest<T extends z.ZodType> {
  system: string;
  user: string;
  schema: T;
  schemaName: string;
  reasoning?: Reasoning;
  maxOutputTokens?: number;
  signal?: AbortSignal;
}

export interface TextRequest {
  system: string;
  user: string;
  reasoning?: Reasoning;
  maxOutputTokens?: number;
  signal?: AbortSignal;
}

export interface LlmProvider {
  readonly name: string;
  completeStructured<T extends z.ZodType>(
    req: StructuredRequest<T>,
    model: string,
  ): Promise<z.infer<T> | null>;
  complete(req: TextRequest, model: string): Promise<string>;
}

/* ── Model assignment ─────────────────────────────────────────────────────
 *
 * Named by role rather than by tier, because the roles have genuinely
 * different constraints and will diverge as the product grows.
 */
export const MODELS = {
  /** Reads a full transcript and quotes evidence accurately. Nobody is waiting. */
  evaluator: process.env.LEVEL_GROUND_EVALUATOR_MODEL || "gpt-5.4",
  /** One classification, concurrent with a live turn. Latency matters. */
  triage: process.env.LEVEL_GROUND_TRIAGE_MODEL || "gpt-5.4-mini",
  /** Intake prose to structured profile. Runs once, during onboarding. */
  profiler: process.env.LEVEL_GROUND_PROFILER_MODEL || "gpt-5.4",
  /** Scores one short drill answer against a rubric. The user is watching a spinner. */
  drill: process.env.LEVEL_GROUND_DRILL_MODEL || "gpt-5.4",
} as const;

/*
 * Effort is set per role, not per model, because it is the dominant term in
 * latency. Scoring a drill against a rubric that is already written down is
 * close to a reading task: measured on a real drill answer, "medium" spent 310
 * reasoning tokens and 9.9s to reach the same verdict "low" reached in 15
 * tokens and 5.5s. Nobody waits on the evaluator, so it keeps "high"; someone
 * waits on every drill, so that one does not.
 */
export const REASONING: Record<keyof typeof MODELS, Reasoning> = {
  evaluator: "high",
  triage: "low",
  profiler: "medium",
  drill: "low",
};

/* ── OpenAI implementation ───────────────────────────────────────────────── */

let openaiClient: OpenAI | null = null;

function openai(): OpenAI {
  if (!openaiClient) {
    openaiClient = new OpenAI({ timeout: 120_000, maxRetries: 1 });
  }
  return openaiClient;
}

class OpenAiProvider implements LlmProvider {
  readonly name = "openai";

  async completeStructured<T extends z.ZodType>(
    req: StructuredRequest<T>,
    model: string,
  ): Promise<z.infer<T> | null> {
    const response = await openai().responses.parse(
      {
        model,
        reasoning: { effort: req.reasoning ?? "medium" },
        max_output_tokens: req.maxOutputTokens ?? 16000,
        input: [
          { role: "system", content: req.system },
          { role: "user", content: req.user },
        ],
        text: { format: zodTextFormat(req.schema, req.schemaName) },
      },
      { signal: req.signal },
    );
    return (response.output_parsed as z.infer<T> | null) ?? null;
  }

  async complete(req: TextRequest, model: string): Promise<string> {
    const response = await openai().responses.create(
      {
        model,
        reasoning: { effort: req.reasoning ?? "medium" },
        max_output_tokens: req.maxOutputTokens ?? 8000,
        input: [
          { role: "system", content: req.system },
          { role: "user", content: req.user },
        ],
      },
      { signal: req.signal },
    );
    return response.output_text ?? "";
  }
}

let provider: LlmProvider | null = null;

/**
 * Provider selection. `anthropic` is implemented and ready — see
 * ./anthropic.ts — and is what §3 of the spec calls for; it is not the default
 * only because the project currently has an OpenAI key. Switching is one env
 * var plus role-appropriate model ids.
 */
export function llm(): LlmProvider {
  if (provider) return provider;

  provider =
    process.env.LEVEL_GROUND_LLM_PROVIDER === "anthropic"
      ? new AnthropicProvider()
      : new OpenAiProvider();
  return provider;
}
