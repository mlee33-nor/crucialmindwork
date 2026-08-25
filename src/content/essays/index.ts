import { FOUNDATIONS } from "./foundations";
import { MIND } from "./mind";
import { TACTICS } from "./tactics";
import type { Essay } from "./types";

export type { Essay, Exchange, Register } from "./types";
export { REGISTER_LABELS } from "./types";
export { FOUNDATIONS, MIND, TACTICS };

export const ESSAYS: Essay[] = [...MIND, ...FOUNDATIONS, ...TACTICS];

export function getEssay(slug: string): Essay | null {
  return ESSAYS.find((e) => e.slug === slug) ?? null;
}

export function essaysIn(section: "foundations" | "tactics"): Essay[] {
  return ESSAYS.filter((e) => e.section === section);
}

/** Next essay in the same section, for the end-of-read continue link. */
export function nextEssay(slug: string): Essay | null {
  const essay = getEssay(slug);
  if (!essay) return null;
  const list = essaysIn(essay.section);
  const index = list.findIndex((e) => e.slug === slug);
  return list[index + 1] ?? null;
}
