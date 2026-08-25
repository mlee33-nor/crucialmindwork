"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getDb, situations, personas } from "@/db";
import type { PrepSheet } from "@/db";
import { and, eq } from "drizzle-orm";

import { requireUser } from "@/lib/auth";
import { llm, MODELS, REASONING } from "@/lib/llm";
import { savePrepPlan } from "@/lib/store";

const sheetSchema = z.object({
  wantForMe: z.string(),
  wantForThem: z.string(),
  wantForRelationship: z.string(),
  falseBinary: z.string(),
  theOneThingIWillConcede: z.string(),
  theInterpretationIWillNotConcede: z.string(),
  theirProbableUnderlyingPurpose: z.string(),
  rehearsedLines: z.array(z.string()).length(3),
  escapeHatch: z.string(),
  whatIAmHereToDo: z.string(),
});

const SYSTEM = `You write a one-page prep sheet for someone about to have a difficult conversation for real.

It has to be usable in a parked car, five minutes before. That constrains everything: short, concrete, and written in their own voice rather than in the vocabulary of a framework. Nobody sitting outside a house wants to read the word "contrasting".

Fields:

- wantForMe / wantForThem / wantForRelationship: one line each. wantForThem must be genuine and specific — if it reads as filler, the conversation has nothing to stand on.
- falseBinary: the trap they are most likely to accept, named in their own terms. "Either I say it and it's a row, or I keep the peace and swallow it."
- theOneThingIWillConcede: a real fact they can concede immediately and without hedging. It must be true and it must cost something.
- theInterpretationIWillNotConcede: the character verdict they will decline, once, calmly.
- theirProbableUnderlyingPurpose: what the other person's hostility is protecting. Written for the reader's eyes only — a note to self, never something to say aloud.
- rehearsedLines: exactly three sentences they could actually say. Plain spoken English. Contractions. No therapy vocabulary, no scripts that sound written. These are lines a real person says out loud, and they should sound like this specific person.
- escapeHatch: the sentence they use to end it with dignity if it goes badly. One line, no apology in it.
- whatIAmHereToDo: one sentence. The thing to hold onto when it turns.`;

export async function generateSheet(situationId: string): Promise<{ ok: boolean }> {
  const user = await requireUser();
  const db = await getDb();

  const [situation] = await db
    .select()
    .from(situations)
    .where(and(eq(situations.id, situationId), eq(situations.userId, user.id)))
    .limit(1);
  if (!situation) return { ok: false };

  const [persona] = await db
    .select()
    .from(personas)
    .where(eq(personas.derivedFromSituationId, situationId))
    .limit(1);

  const profile = situation.profileJson;

  try {
    const sheet = await llm().completeStructured(
      {
        system: SYSTEM,
        user: `## The situation
${profile.summary}

## Who they are
${profile.counterpartRole}

## What they do when it turns
${profile.counterpartTactics.join(", ")}

## This person's own pattern under pressure
Failure mode: ${profile.userFailureMode}
Specifics: ${profile.userSpecificPatterns.join("; ")}
Tasks they are trying to own that are not theirs: ${profile.likelyTaskConfusion.join("; ")}
Comfortable story probably running: ${profile.probableComfortableStory}

${
  persona
    ? `## What we know about the counterpart
Their grievance, in their words: "${persona.configJson.grievance}"
What is underneath it: ${persona.configJson.underlyingPurpose}
What actually reaches them: ${persona.configJson.disarmers.join("; ")}
What ends the conversation: ${persona.configJson.hardLimits.join("; ")}`
    : ""
}

Write the sheet.`,
        schema: sheetSchema,
        schemaName: "prep_sheet",
        reasoning: REASONING.profiler,
        maxOutputTokens: 6000,
      },
      MODELS.evaluator,
    );

    if (!sheet) return { ok: false };

    const [a, b, c] = sheet.rehearsedLines;
    const prepSheet: PrepSheet = {
      ...sheet,
      rehearsedLines: [a ?? "", b ?? "", c ?? ""],
    };

    await savePrepPlan({ situationId, milestones: [], prepSheet });
    revalidatePath("/prep");
    return { ok: true };
  } catch (error) {
    console.error("[prep] sheet generation failed", error);
    return { ok: false };
  }
}
