import { redirect } from "next/navigation";

/**
 * The programmes index is gone.
 *
 * Its shelf now lives inside the library under Situations, alongside Mind and
 * Talk, because two separate places to "start learning something" was exactly
 * the scatter the library was rebuilt to remove. Individual programmes are
 * still at /workshops/[slug].
 */
export default function ProgrammesIndex() {
  redirect("/library");
}
