"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";

import { getDb, users, type AccessibilityPrefs, type VoicePrefs } from "@/db";
import { claimAccount, requireUser, signOut } from "@/lib/auth";
import { deleteUserData, exportUserData } from "@/lib/store";

export async function claim(
  _prev: { message: string } | null,
  formData: FormData,
): Promise<{ message: string }> {
  const email = String(formData.get("email") ?? "");
  const result = await claimAccount(email);
  if (!result.ok) return { message: result.reason };
  revalidatePath("/settings");
  return { message: "Saved." };
}

export async function savePrefs(formData: FormData): Promise<void> {
  const user = await requireUser();
  const db = await getDb();

  const voicePrefs: VoicePrefs = {
    provider: user.voicePrefs.provider,
    volume: user.voicePrefs.volume,
    textOnly: formData.get("textOnly") === "on",
    allowInterruptions: formData.get("allowInterruptions") === "on",
  };

  const accessibilityPrefs: AccessibilityPrefs = {
    reducedMotion: formData.get("reducedMotion") === "on",
    transcriptAlwaysVisible: formData.get("transcriptAlwaysVisible") === "on",
    fontScale: user.accessibilityPrefs.fontScale,
    highContrast: formData.get("highContrast") === "on",
  };

  await db.update(users).set({ voicePrefs, accessibilityPrefs }).where(eq(users.id, user.id));
  revalidatePath("/settings");
}

/** §9.8 — full export, working from day one. */
export async function exportData(): Promise<string> {
  const user = await requireUser();
  const data = await exportUserData(user.id);
  return JSON.stringify(data, null, 2);
}

/** §9.8 — one-click hard delete. The row goes and every FK cascades. */
export async function deleteEverything(): Promise<void> {
  const user = await requireUser();
  await deleteUserData(user.id);
  await signOut();
  redirect("/");
}
