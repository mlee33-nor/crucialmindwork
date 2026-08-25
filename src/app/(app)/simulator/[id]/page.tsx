import { notFound, redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { getSessionWithEverything } from "@/lib/store";

import { LiveSession } from "./live-session";

export const metadata = { title: "Session" };
export const dynamic = "force-dynamic";

export default async function SessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const found = await getSessionWithEverything(id, user.id);

  if (!found || !found.persona) notFound();
  // A finished session is not re-enterable; its debrief is the destination.
  if (found.session.status !== "in_progress") {
    redirect(`/simulator/${id}/debrief`);
  }

  return (
    <LiveSession
      sessionId={id}
      persona={found.persona.configJson}
      difficulty={found.session.difficulty}
    />
  );
}
