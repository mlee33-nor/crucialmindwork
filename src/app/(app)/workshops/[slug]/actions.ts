"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { advanceWorkshop } from "@/lib/store";

export async function advanceLesson(formData: FormData): Promise<void> {
  const user = await requireUser();
  const slug = String(formData.get("slug") ?? "");
  const lessonIndex = Number(formData.get("lessonIndex") ?? 0);
  const completed = Boolean(formData.get("completed"));

  if (!slug) return;

  await advanceWorkshop(user.id, slug, lessonIndex, completed);

  revalidatePath(`/workshops/${slug}`);
  revalidatePath("/workshops");
  revalidatePath("/dashboard");
}
