"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { markStep } from "@/lib/store";

/**
 * Mark a curriculum step done or skipped.
 *
 * Skipping is deliberately one click and carries no friction — no "are you
 * sure", no warning. The path remembers it and shows it back, which is the
 * whole mechanism: you are not losing the step, you are deferring it.
 */
export async function setStep(formData: FormData): Promise<void> {
  const user = await requireUser();
  const key = String(formData.get("key") ?? "");
  const state = String(formData.get("state") ?? "done");
  if (!key) return;

  await markStep(user.id, key, state === "skipped" ? "skipped" : "done");

  revalidatePath("/library");
  revalidatePath("/dashboard");
}
