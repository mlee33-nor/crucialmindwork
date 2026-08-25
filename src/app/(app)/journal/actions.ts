"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { saveJournalEntry } from "@/lib/store";

export async function addEntry(formData: FormData): Promise<void> {
  const user = await requireUser();
  const content = String(formData.get("content") ?? "").trim();
  const type = String(formData.get("type") ?? "free_note");

  if (!content) return;

  await saveJournalEntry({
    userId: user.id,
    type: type as "story_audit" | "session_note" | "free_note" | "post_conversation",
    content,
  });

  revalidatePath("/journal");
}
