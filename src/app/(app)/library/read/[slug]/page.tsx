import Link from "next/link";
import { notFound } from "next/navigation";

import { Prose } from "@/components/prose";
import { Badge, ButtonLink, Card, cx } from "@/components/ui";
import { ESSAYS, getEssay, nextEssay } from "@/content/essays";
import { REGISTER_LABELS, type Exchange } from "@/content/essays";
import { getDrill } from "@/content/drills";
import { DIMENSION_LABELS } from "@/lib/domain";

export const dynamicParams = false;

export function generateStaticParams() {
  return ESSAYS.map((essay) => ({ slug: essay.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const essay = getEssay(slug);
  return { title: essay?.title ?? "Library" };
}

export default async function EssayPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const essay = getEssay(slug);
  if (!essay) notFound();

  const drill = essay.drill ? getDrill(essay.drill) : null;
  const next = nextEssay(slug);

  return (
    <article className="max-w-3xl">
      <Link
        href="/library"
        className="text-[14px] font-medium text-[var(--color-fg-subtle)] hover:text-[var(--color-fg-muted)]"
      >
        ← Library
      </Link>

      <header className="mt-5 mb-9">
        <div className="flex items-center gap-2.5 mb-3">
          <Badge tone="brand">
            {essay.section === "foundations" ? "Inner game" : "Outer game"}
          </Badge>
          <span className="text-[13.5px] text-[var(--color-fg-subtle)]">
            {essay.readingMinutes} min read
          </span>
        </div>
        <h1 className="text-[36px] font-semibold tracking-[-0.03em] leading-[1.12]">
          {essay.title}
        </h1>
        <p className="mt-3 text-[17px] text-[var(--color-fg-muted)] leading-relaxed max-w-[60ch]">
          {essay.standfirst}
        </p>
      </header>

      {/* The takeaway, visually distinct — §5.2. */}
      <Card className="relative overflow-hidden mb-9">
        <div className="absolute inset-0 grad-brand opacity-[0.06] pointer-events-none" />
        <blockquote className="relative p-6 sm:p-7">
          <p className="reading text-[21px] leading-[1.5] font-medium">
            {essay.pullQuote}
          </p>
        </blockquote>
      </Card>

      <Prose markdown={essay.body} />

      {/* ── In the room ───────────────────────────────────────────────── */}
      {essay.inTheRoom.length > 0 && (
        <section className="mt-12">
          <h2 className="text-[14px] font-semibold uppercase tracking-[0.12em] text-[var(--color-brand-600)] mb-1">
            In the room
          </h2>
          <p className="text-[14px] text-[var(--color-fg-muted)] mb-5 max-w-[60ch]">
            The same idea, in live dialogue. Read the notes underneath — they are where
            the difference is.
          </p>
          <div className="space-y-4">
            {essay.inTheRoom.map((exchange, index) => (
              <ExchangeCard key={index} exchange={exchange} />
            ))}
          </div>
        </section>
      )}

      {/* ── The failure mode ──────────────────────────────────────────── */}
      <section className="mt-11">
        <h2 className="text-[14px] font-semibold uppercase tracking-[0.12em] text-[var(--color-signal)] mb-1">
          The failure mode
        </h2>
        <p className="text-[14px] text-[var(--color-fg-muted)] mb-4 max-w-[60ch]">
          How this goes wrong when it is misapplied. Worth as much as the technique.
        </p>
        <Card className="p-6 border-[var(--color-signal)]/25">
          <Prose markdown={essay.failureMode} />
        </Card>
      </section>

      {/* ── Practice ──────────────────────────────────────────────────── */}
      <section className="mt-11 grid sm:grid-cols-2 gap-4">
        {drill && (
          <Card interactive className="p-5">
            <Badge tone="brand">Drill · {drill.minutes} min</Badge>
            <h3 className="mt-3 text-[16px] font-semibold">{drill.title}</h3>
            <p className="mt-1 text-[14.5px] text-[var(--color-fg-muted)] leading-relaxed">
              {drill.blurb}
            </p>
            <Link
              href={`/drills/${drill.id}`}
              className="mt-3 inline-block text-[14.5px] font-medium text-[var(--color-brand-600)]"
            >
              Practise this →
            </Link>
          </Card>
        )}
        {essay.simulatorBrief && (
          <Card interactive className="p-5">
            <Badge tone="brand">Simulator</Badge>
            <h3 className="mt-3 text-[16px] font-semibold">Practise this out loud</h3>
            <p className="mt-1 text-[14.5px] text-[var(--color-fg-muted)] leading-relaxed">
              {essay.simulatorBrief}
            </p>
            <Link
              href="/simulator"
              className="mt-3 inline-block text-[14.5px] font-medium text-[var(--color-brand-600)]"
            >
              Run a scenario →
            </Link>
          </Card>
        )}
      </section>

      {essay.dimensions.length > 0 && (
        <p className="mt-8 text-[13.5px] text-[var(--color-fg-subtle)]">
          Scored in your sessions as:{" "}
          {essay.dimensions.map((d) => DIMENSION_LABELS[d]).join(", ")}.
        </p>
      )}

      {next && (
        <div className="mt-10 pt-7 border-t border-[var(--color-border)]">
          <div className="text-[13px] uppercase tracking-[0.1em] text-[var(--color-fg-subtle)] mb-1.5">
            Next
          </div>
          <Link href={`/library/read/${next.slug}`} className="group">
            <h3 className="text-[20px] font-semibold tracking-[-0.02em] group-hover:text-[var(--color-brand-600)] transition-colors duration-150">
              {next.title}
            </h3>
            <p className="mt-1 text-[14px] text-[var(--color-fg-muted)] max-w-[60ch]">
              {next.standfirst}
            </p>
          </Link>
        </div>
      )}
    </article>
  );
}

function ExchangeCard({ exchange }: { exchange: Exchange }) {
  return (
    <Card className="overflow-hidden">
      <div className="px-5 pt-4 pb-3 border-b border-[var(--color-border)]">
        <Badge tone="neutral">{REGISTER_LABELS[exchange.register]}</Badge>
        <p className="mt-2 text-[14px] text-[var(--color-fg-muted)] italic">{exchange.setting}</p>
      </div>
      <div className="p-5 space-y-3">
        {exchange.lines.map((line, index) => (
          <div
            key={index}
            className={cx("flex gap-3", line.speaker === "you" && "flex-row-reverse")}
          >
            <span
              className={cx(
                "shrink-0 text-[12.5px] font-semibold uppercase tracking-[0.08em] mt-1.5 w-9",
                line.speaker === "you"
                  ? "text-[var(--color-brand-600)] text-right"
                  : "text-[var(--color-fg-subtle)]",
              )}
            >
              {line.speaker === "you" ? "You" : "Them"}
            </span>
            <p
              className={cx(
                "reading text-[16px] px-3.5 py-2 rounded-[12px] max-w-[80%]",
                line.speaker === "you"
                  ? "bg-[var(--color-brand-50)]"
                  : "bg-[var(--color-surface-2)]",
              )}
            >
              {line.text}
            </p>
          </div>
        ))}
      </div>
      <div className="px-5 py-3.5 bg-[var(--color-surface)] border-t border-[var(--color-border)]">
        <p className="text-[14px] text-[var(--color-fg-muted)] leading-relaxed">
          {exchange.note}
        </p>
      </div>
    </Card>
  );
}
