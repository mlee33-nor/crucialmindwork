import { NextResponse } from "next/server";

import { getAccessToken, getConfigId } from "@/lib/voice/hume/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Mints a short-lived Hume access token for the browser and tells it which EVI
 * config to connect against. The secret key never leaves the server.
 */
export async function POST() {
  try {
    const [accessToken, configId] = await Promise.all([
      getAccessToken(),
      getConfigId(),
    ]);
    return NextResponse.json(
      { accessToken, configId },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[voice/token]", error);
    return NextResponse.json(
      { error: "Voice service is unavailable." },
      { status: 503 },
    );
  }
}
