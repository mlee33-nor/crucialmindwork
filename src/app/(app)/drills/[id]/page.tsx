import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/shell";
import { Badge } from "@/components/ui";
import { DRILLS, getDrill } from "@/content/drills";
import { DIMENSION_LABELS } from "@/lib/domain";

import { DrillRunner } from "./drill-runner";

export const dynamicParams = false;

export function generateStaticParams() {
  return DRILLS.filter((d) => d.available).map((d) => ({ id: d.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: getDrill(id)?.title ?? "Drill" };
}

export default async function DrillPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const drill = getDrill(id);
  if (!drill || !drill.available) notFound();

  return (
    <div className="max-w-2xl mx-auto">
      <Link
        href="/drills"
        className="text-[14px] font-medium text-[var(--color-fg-subtle)] hover:text-[var(--color-fg-muted)]"
      >
        ← Drills
      </Link>

      <div className="mt-4">
        <PageHeader
          eyebrow={`${drill.minutes} minutes · trains ${DIMENSION_LABELS[drill.dimension]}`}
          title={drill.title}
          lede={drill.blurb}
        />
      </div>

      <DrillRunner drill={drill} />

      {drill.kind === "sort" && (
        <p className="mt-5 text-[13.5px] text-[var(--color-fg-subtle)] text-center max-w-lg mx-auto">
          Some of these are deliberately ambiguous. Separation of tasks tells you what
          you control — not what you owe, and the two are easy to confuse.
        </p>
      )}
    </div>
  );
}
