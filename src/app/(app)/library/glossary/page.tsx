import Link from "next/link";

import { PageHeader } from "@/components/shell";
import { Card } from "@/components/ui";
import { getEssay } from "@/content/essays";
import { GLOSSARY } from "@/content/glossary";

export const metadata = { title: "Glossary" };

export default function GlossaryPage() {
  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="Glossary"
        lede="Every term, cross-linked to where it is developed properly."
      />

      <div className="max-w-3xl space-y-3">
        {GLOSSARY.map((entry) => (
          <Card key={entry.term} className="p-5">
            <h2 className="text-[16px] font-semibold tracking-[-0.01em]">{entry.term}</h2>
            <p className="mt-1.5 text-[14.5px] text-[var(--color-fg-muted)] leading-relaxed">
              {entry.definition}
            </p>
            {entry.essays.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
                {entry.essays.map((slug) => {
                  const essay = getEssay(slug);
                  if (!essay) return null;
                  return (
                    <Link
                      key={slug}
                      href={`/library/read/${slug}`}
                      className="text-[14px] font-medium text-[var(--color-brand-600)] hover:underline"
                    >
                      {essay.title}
                    </Link>
                  );
                })}
              </div>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}
