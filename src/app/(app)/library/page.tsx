import Link from "next/link";
import { ArrowUpRight, Brain, DoorOpen, Lock, MessagesSquare, SkipForward } from "lucide-react";

import { Artwork, Ring, artFor } from "@/components/artwork";
import { cx } from "@/components/ui";
import { SECTIONS, TRACKS, tally, type Track } from "@/content/curriculum";
import { livePrograms } from "@/content/workshops";
import { requireUser } from "@/lib/auth";
import { getCurriculumProgress, getWorkshopProgress, type StepState } from "@/lib/store";

export const metadata = { title: "Library" };
export const dynamic = "force-dynamic";

/**
 * Two halves, four tracks each.
 *
 * The old library was one flat list of twenty-one essays with no argument
 * about the order — scattered, exactly as described. This has a spine: MIND
 * answers what is yours and what freedom is for; TALK answers what to say.
 * Each track opens with the question it exists to answer, in the words someone
 * would actually use, because that is how people find their way to the right
 * one.
 */
export default async function LibraryPage() {
  const user = await requireUser();
  const [progress, programRows] = await Promise.all([
    getCurriculumProgress(user.id),
    getWorkshopProgress(user.id),
  ]);
  const programs = livePrograms();

  const skipped = [...progress.entries()].filter(([, s]) => s === "skipped").length;

  return (
    <>
      <header className="mb-9 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="heading">Library</h1>
          <p className="mt-1.5 text-[15px] text-[var(--color-fg-subtle)]">
            Two halves. Start with whichever question is bothering you.
          </p>
        </div>
        <Link
          href="/library/glossary"
          className="press press-secondary inline-flex items-center gap-1.5 h-10 px-4 text-[14px]"
        >
          Glossary
          <ArrowUpRight className="w-4 h-4" strokeWidth={2.25} />
        </Link>
      </header>

      {skipped > 0 && (
        <div className="card px-5 py-3.5 mb-8 flex items-center gap-3">
          <SkipForward className="w-[18px] h-[18px] text-[var(--color-brand-600)] shrink-0" strokeWidth={2.25} />
          <p className="text-[14.5px] text-[var(--color-fg-muted)]">
            <span className="font-semibold text-[var(--color-fg)]">
              {skipped} practice {skipped === 1 ? "step" : "steps"} skipped.
            </span>{" "}
            Marked on the path below — come back whenever you want them.
          </p>
        </div>
      )}

      <div className="space-y-12">
        {SECTIONS.map((section) => {
          const tracks = TRACKS.filter((t) => t.section === section.id);
          const Icon = section.id === "mind" ? Brain : MessagesSquare;

          return (
            <section key={section.id}>
              {/* Section header */}
              <div className="flex items-start gap-4 mb-6">
                <span className="grid place-items-center w-12 h-12 rounded-2xl grad-brand shadow-[var(--shadow-sm)] shrink-0">
                  <Icon className="w-6 h-6 text-white" strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <h2 className="display-3 leading-none">{section.title}</h2>
                  <p className="mt-1.5 text-[15px] text-[var(--color-fg-muted)]">
                    {section.tagline}
                  </p>
                  <p className="mt-1 text-[13px] text-[var(--color-fg-subtle)]">
                    {section.sources}
                  </p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                {tracks.map((track) => (
                  <TrackCard key={track.slug} track={track} progress={progress} />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* ── Situations ──────────────────────────────────────────────────── */}
      <section className="mt-12">
        <div className="flex items-start gap-4 mb-6">
          <span className="grid place-items-center w-12 h-12 rounded-2xl bg-[var(--color-surface-2)] border border-[var(--color-border)] shrink-0">
            <DoorOpen className="w-6 h-6 text-[var(--color-fg-muted)]" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <h2 className="display-3 leading-none">Situations</h2>
            <p className="mt-1.5 text-[15px] text-[var(--color-fg-muted)]">
              The same skills, in one specific room.
            </p>
            <p className="mt-1 text-[13px] text-[var(--color-fg-subtle)]">
              Optional. Take one when the room is the problem, not the idea.
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {programs.map((program) => {
            const row = programRows.find((r) => r.workshopSlug === program.slug);
            const at = row?.lessonIndex ?? 0;
            const pct = Math.round((at / program.lessons.length) * 100);

            const inner = (
              <>
                <div className="relative h-[92px] bg-[var(--color-surface)]">
                  <Artwork kind={artFor(program.slug)} seed={program.slug.length} />
                  <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-elevated)] to-transparent" />
                  {!program.available && (
                    <span className="absolute top-2.5 right-2.5 grid place-items-center w-7 h-7 rounded-full bg-[var(--color-elevated)] border border-[var(--color-border)]">
                      <Lock className="w-3.5 h-3.5 text-[var(--color-fg-subtle)]" strokeWidth={2.5} />
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[15.5px] font-semibold tracking-[-0.015em] leading-snug">
                        {program.title}
                      </h3>
                      <p className="mt-1 text-[13px] text-[var(--color-fg-subtle)] leading-snug line-clamp-2">
                        {program.blurb}
                      </p>
                    </div>
                    {program.available && at > 0 && (
                      <Ring value={pct} size={36} stroke={4} className="shrink-0">
                        <span className="text-[10px] font-bold tabular-nums">{at}</span>
                      </Ring>
                    )}
                  </div>
                  <p className="mt-2.5 text-[12.5px] text-[var(--color-fg-subtle)]">
                    {program.available
                      ? `${program.lessons.length} ${program.lessons.length === 1 ? "lesson" : "lessons"}`
                      : "Coming soon"}
                  </p>
                </div>
              </>
            );

            return program.available ? (
              <Link
                key={program.slug}
                href={`/workshops/${program.slug}`}
                className="card card-hover overflow-hidden"
              >
                {inner}
              </Link>
            ) : (
              <div key={program.slug} className="card overflow-hidden opacity-60">
                {inner}
              </div>
            );
          })}
        </div>
      </section>

      <p className="mt-12 max-w-2xl text-[13.5px] text-[var(--color-fg-subtle)] leading-relaxed">
        Original writing throughout, drawing on Adler&rsquo;s individual psychology, the
        Stoics — chiefly Epictetus and Marcus Aurelius — and the modern literature on
        dialogue under pressure. Level Ground is not affiliated with or licensed from any
        of them.
      </p>
    </>
  );
}

function TrackCard({
  track,
  progress,
}: {
  track: Track;
  progress: Map<string, StepState>;
}) {
  const { total, done, skipped: skippedCount, pct } = tally(track, progress);

  const readMinutes = track.units
    .flatMap((u) => u.steps)
    .filter((s) => s.kind === "read").length;

  return (
    <Link href={`/library/${track.slug}`} className="card card-hover card-lit p-5 flex gap-4">
      <Ring value={pct} size={52} stroke={5} className="shrink-0 mt-0.5">
        <span className="text-[12.5px] font-bold tabular-nums">
          {done}
          <span className="text-[var(--color-fg-subtle)]">/{total}</span>
        </span>
      </Ring>

      <div className="min-w-0 flex-1">
        <h3 className="text-[17px] font-semibold tracking-[-0.02em] leading-snug">
          {track.title}
        </h3>
        <p className="mt-1 reading text-[15px] leading-snug text-[var(--color-fg-muted)]">
          {track.question}
        </p>

        <div className="mt-3 flex items-center gap-3 text-[13px] text-[var(--color-fg-subtle)]">
          <span>{track.units.length} units</span>
          <span className="w-1 h-1 rounded-full bg-[var(--color-border-strong)]" />
          <span>{readMinutes} reads</span>
          {skippedCount > 0 && (
            <>
              <span className="w-1 h-1 rounded-full bg-[var(--color-border-strong)]" />
              <span className={cx("inline-flex items-center gap-1 text-[var(--color-brand-600)]")}>
                <SkipForward className="w-3.5 h-3.5" strokeWidth={2.5} />
                {skippedCount} skipped
              </span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
}
