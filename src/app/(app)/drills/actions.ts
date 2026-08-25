"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getDrill } from "@/content/drills";
import { requireUser } from "@/lib/auth";
import { llm, MODELS, REASONING } from "@/lib/llm";
import { saveDrillAttempt } from "@/lib/store";

const feedbackSchema = z.object({
  score: z.number().min(0).max(100),
  verdict: z.string(),
  whatWorked: z.array(z.string()),
  whatMissed: z.array(z.string()),
  modelAnswer: z.string(),
});

export type DrillFeedbackResult =
  | { ok: true; score: number; verdict: string; whatWorked: string[]; whatMissed: string[]; modelAnswer: string }
  | { ok: false; message: string };

/**
 * Score a written drill.
 *
 * The rubric lives on the drill definition rather than here, so the standard a
 * user is judged against sits next to the drill they can read — the same
 * principle as the session rubric being shown in the debrief. A score nobody
 * can audit is a score nobody trusts.
 */
export async function submitDrill(args: {
  drillId: string;
  prompt: string;
  answer: string;
}): Promise<DrillFeedbackResult> {
  const user = await requireUser();
  const drill = getDrill(args.drillId);

  if (!drill || !drill.rubric) {
    return { ok: false, message: "That drill cannot be scored." };
  }
  if (args.answer.trim().length < 5) {
    return { ok: false, message: "Write a bit more first." };
  }

  try {
    const feedback = await llm().completeStructured(
      {
        system: `${drill.rubric}

Write feedback directly to the user, in the second person. Be specific and be warm without being soft — this person is practising something difficult and vague encouragement wastes their time.

whatWorked and whatMissed are each one to three short, concrete points. Do not pad them; an empty list is better than a filler entry.

modelAnswer is a strong version of the answer, written in ordinary spoken English. Not a template and not a therapist's script — something a real person could actually say out loud.`,
        user: `The prompt was:\n\n${args.prompt}\n\nTheir answer:\n\n${args.answer}`,
        schema: feedbackSchema,
        schemaName: "drill_feedback",
        reasoning: REASONING.drill,
        maxOutputTokens: 6000,
      },
      MODELS.drill,
    );

    if (!feedback) return { ok: false, message: "Could not score that. Try again." };

    await saveDrillAttempt({
      userId: user.id,
      drillType: drill.dbType,
      promptText: args.prompt,
      input: args.answer,
      score: feedback.score,
      feedback: {
        verdict: feedback.verdict,
        whatWorked: feedback.whatWorked,
        whatMissed: feedback.whatMissed,
        modelAnswer: feedback.modelAnswer,
        dimension: drill.dimension,
      },
      dimension: drill.dimension,
    });

    revalidatePath("/dashboard");
    revalidatePath("/progress");

    return { ok: true, ...feedback };
  } catch (error) {
    console.error("[drills] scoring failed", error);
    return { ok: false, message: "Could not reach the scorer. Your answer was not lost." };
  }
}

/** Task Sorter has a fixed answer key, so it is scored locally and for free. */
export async function recordSortAttempt(args: {
  correct: number;
  total: number;
  detail: string;
}): Promise<void> {
  const user = await requireUser();
  const drill = getDrill("task-sorter");
  if (!drill) return;

  const score = Math.round((args.correct / Math.max(1, args.total)) * 100);

  await saveDrillAttempt({
    userId: user.id,
    drillType: "task_sorter",
    promptText: "Task Sorter — sort each item into mine or theirs.",
    input: args.detail,
    score,
    feedback: {
      verdict: `${args.correct} of ${args.total} sorted correctly.`,
      whatWorked: [],
      whatMissed: [],
      modelAnswer: null,
      dimension: drill.dimension,
    },
    dimension: drill.dimension,
  });

  revalidatePath("/dashboard");
  revalidatePath("/progress");
}
