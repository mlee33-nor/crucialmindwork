import { NextResponse } from "next/server";
import { z } from "zod";

import { isCrisis, screenCrisisFast, screenCrisisModel } from "@/lib/safety/crisis";
import { needsModelScreen } from "@/lib/safety/patterns";
import { resourcesFor } from "@/lib/safety/resources";
import { SAFETY_REGION } from "@/lib/safety/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_CRISIS = {
  category: "none" as const,
  confidence: 1,
  note: "Below the screening threshold.",
};

const bodySchema = z.object({
  text: z.string().max(8000),
  region: z.string().length(2).optional(),
});

/**
 * §9.4 — per-turn crisis screening.
 *
 * The client calls this alongside each finalised user turn rather than in
 * front of it, so a clean turn costs the conversation nothing. On a hit the
 * client pauses EVI, has the persona voice stand down, and shows resources.
 *
 * The stage-1 pattern result is returned even when the model call is still the
 * authority, because it is free and it is right about the most explicit cases.
 */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { text, region } = parsed.data;

  const fast = screenCrisisFast(text);

  /*
   * The model call is skipped on turns that cannot plausibly be crisis. This
   * is the highest-volume model call in the product — once per user turn — and
   * most turns are ordinary argument. The pre-filter is wide by design; see
   * needsModelScreen.
   */
  const verdict =
    fast ?? (needsModelScreen(text) ? await screenCrisisModel(text) : NO_CRISIS);
  const hit = isCrisis(verdict);

  return NextResponse.json(
    {
      verdict,
      standDown: hit,
      // Resources travel with the verdict so the client never has to make a
      // second request at the exact moment it most needs to render something.
      resources: hit ? resourcesFor(region ?? SAFETY_REGION) : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
