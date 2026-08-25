import { NextResponse } from "next/server";
import { z } from "zod";

import { llm, MODELS } from "@/lib/llm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  personaName: z.string(),
  turns: z
    .array(z.object({ speaker: z.enum(["user", "persona"]), text: z.string() }))
    .max(20),
});

const hintSchema = z.object({
  /** Empty string means "say nothing" — the common and correct answer. */
  hint: z.string(),
});

const SYSTEM = `You are a coach watching a rehearsal of a difficult conversation. You may offer the user ONE short line of guidance between turns.

Your default is silence. Most moments do not need a hint, and a coach who speaks constantly turns a conversation into a exam. Return an empty hint unless there is a specific, actionable move available right now.

Offer a hint when you can see a concrete opening:
- They are being misread and have not contrasted. ("He's misread your intent. Say what you don't mean first, then what you do.")
- They have denied the same interpretation more than once. ("You've said that twice. Say it once and stop.")
- The same grievance has come round a third time. ("Third time on this. Stop arguing the instance — name the pattern.")
- They are over-explaining. ("You answered two sentences ago. Stop there.")
- There is a true fact they keep dodging. ("There's something true in that. Concede it fast and move.")
- They are seeking approval. ("You don't need him to agree. Say it plainly.")
- They are counter-attacking. ("That's still the ladder. Come down and answer the question.")

Rules:
- Under 15 words. It is read in one glance, mid-conversation.
- Name the MOVE, not the theory. Never say "use contrasting" — say what to say.
- Never write their line for them word-for-word. Point, do not script.
- Never comment on how they are doing. No praise, no criticism.
- If they are handling it well, stay silent.`;

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ hint: "" }, { status: 200 });
  }

  const { personaName, turns } = parsed.data;
  if (turns.length < 2) return NextResponse.json({ hint: "" });

  const transcript = turns
    .map((t) => `${t.speaker === "user" ? "THEM" : personaName.toUpperCase()}: ${t.text}`)
    .join("\n");

  try {
    const result = await llm().completeStructured(
      {
        system: SYSTEM,
        user: `Recent exchange (THEM = the person you are coaching):\n\n${transcript}\n\nOne hint, or an empty string.`,
        schema: hintSchema,
        schemaName: "coach_hint",
        reasoning: "low",
        maxOutputTokens: 2000,
      },
      MODELS.triage,
    );
    return NextResponse.json(
      { hint: result?.hint?.trim() ?? "" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    // The whisper is a nicety. Its failure is silent by design.
    return NextResponse.json({ hint: "" });
  }
}
