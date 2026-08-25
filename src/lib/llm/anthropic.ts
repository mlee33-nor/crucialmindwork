import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";

import type { LlmProvider, StructuredRequest, TextRequest } from "./index";

/**
 * The Claude implementation of the text-LLM seam.
 *
 * §3 of the spec calls for Claude on the text side. This is that, written and
 * ready; it is not the default only because the project currently has an
 * OpenAI key and not an Anthropic one. Set ANTHROPIC_API_KEY (or run
 * `ant auth login`) and LEVEL_GROUND_LLM_PROVIDER=anthropic, and the evaluator,
 * the crisis classifier, and the situation profiler all move across without a
 * caller changing.
 *
 * Model ids to use with it, per role: `claude-opus-5` for the evaluator and
 * profiler, and `claude-opus-5` for triage as well — latency on the triage
 * path is managed with low effort rather than by downgrading the model, since
 * its false negatives are the most costly errors in the product.
 */
export class AnthropicProvider implements LlmProvider {
  readonly name = "anthropic";

  private client: Anthropic | null = null;

  private sdk(): Anthropic {
    if (!this.client) {
      this.client = new Anthropic({ timeout: 120_000, maxRetries: 1 });
    }
    return this.client;
  }

  /**
   * Effort, not thinking mode, is the latency lever here. Disabling thinking
   * on this model family lets reasoning and tool syntax leak into visible
   * text, which in a product that speaks its output aloud would be audible.
   */
  private effort(reasoning: StructuredRequest<z.ZodType>["reasoning"]) {
    switch (reasoning) {
      case "minimal":
      case "low":
        return "low" as const;
      case "medium":
        return "medium" as const;
      default:
        return "high" as const;
    }
  }

  async completeStructured<T extends z.ZodType>(
    req: StructuredRequest<T>,
    model: string,
  ): Promise<z.infer<T> | null> {
    const response = await this.sdk().messages.parse(
      {
        model,
        max_tokens: req.maxOutputTokens ?? 16000,
        thinking: { type: "adaptive" },
        output_config: {
          effort: this.effort(req.reasoning),
          // zod 3.25 and 4.x ship different internal type shapes, and the two
          // SDKs' helpers target different ones — OpenAI's zodTextFormat wants
          // the v3 shape, Anthropic's zodOutputFormat the v4 shape. The schemas
          // themselves are compatible at runtime; only the compile-time
          // generics disagree, so the cast is confined to this one boundary
          // rather than pushed out into every caller's schema definition.
          format: zodOutputFormat(req.schema as never),
        },
        system: [
          {
            type: "text",
            text: req.system,
            // The system prompt is identical across every call of a given
            // role — the rubric, the triage instructions — while the user
            // content varies per session. That is exactly the shape prompt
            // caching wants.
            cache_control: { type: "ephemeral" },
          },
        ],
        messages: [{ role: "user", content: req.user }],
      },
      { signal: req.signal },
    );
    return (response.parsed_output as z.infer<T> | null) ?? null;
  }

  async complete(req: TextRequest, model: string): Promise<string> {
    const response = await this.sdk().messages.create(
      {
        model,
        max_tokens: req.maxOutputTokens ?? 8000,
        thinking: { type: "adaptive" },
        output_config: { effort: this.effort(req.reasoning) },
        system: [
          {
            type: "text",
            text: req.system,
            cache_control: { type: "ephemeral" },
          },
        ],
        messages: [{ role: "user", content: req.user }],
      },
      { signal: req.signal },
    );

    return response.content
      .filter((block): block is Anthropic.TextBlock => block.type === "text")
      .map((block) => block.text)
      .join("");
  }
}
