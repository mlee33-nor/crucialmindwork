import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Check,
  Mic,
  RotateCcw,
  SkipForward,
  Zap,
} from "lucide-react";

import { Artwork, Ring, artFor } from "@/components/artwork";
import { Button, cx } from "@/components/ui";
import { TRACKS, getTrack, stepKey, type Step } from "@/content/curriculum";
import { getDrill } from "@/content/drills";
import { getEssay } from "@/content/essays";
import { LIBRARY_PERSONAS, type LibraryPersonaKey } from "@/lib/persona/library";
import { requireUser } from "@/lib/auth";
import { getCurriculumProgress, type StepState } from "@/lib/store";

import { beginSession } from "../../simulator/actions";
import { setStep } from "../actions";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return TRACKS.map((t) => ({ track: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ track: string }> }) {
  const { track } = await params;
  return { title: getTrack(track)?.title ?? "Library" };
}

/**
 * A track, as a path of units.
 *
 * Each unit is read → drill → practice, and every step can be marked done or
 * passed over. Practice steps carry an explicit Skip, because asking someone
 * to go and be shouted at by a simulated relative is a genuine ask and a
 * curriculum that blocks on it will simply be abandoned instead.
 *
 * A skipped step keeps its place and shows a distinct state, so the path
 * stays honest about what you have and have not done.
 */
export default async function TrackPage({
  params,
}: {
  params: Promise<{ track: string }>;
}) {
  const { track: slug } = await params;
  const track = getTrack(slug);
  if (!track) notFound();

  const user = await requireUser();
  const progress = await getCurriculumProgress(user.id);

  const total = track.units.reduce((n, u) => n + u.steps.length, 0);
  const done = track.units.reduce(
    (n, u) =>
      n + u.steps.filter((_, i) => progress.get(stepKey(slug, u.slug, i)) === "done").length,
    0,
  );
  const skipped = track.units.reduce(
    (n, u) =>
      n + u.steps.filter((_, i) => progress.get(stepKey(slug, u.slug, i)) === "skipped").length,
    0,
  );

  return (
    <div className="max-w-3xl mx-auto">
      <Link
        href="/library"
        className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[var(--color-fg-subtle)] hover:text-[var(--color-fg)] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={2.25} />
        Library
      </Link>

      {/* Track banner */}
      <div className="card card-lit overflow-hidden mt-4 mb-9">
        <div className="relative h-[120px] bg-[var(--color-surface)]">
          <Artwork kind={artFor(track.slug)} seed={track.slug.length} />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-elevated)] via-[var(--color-elevated)]/30 to-transparent" />
        </div>
        <div className="px-6 pb-6 -mt-3 relative flex items-end gap-5">
          <div className="min-w-0 flex-1">
            <div className="eyebrow mb-1.5">
              {track.section === "mind" ? "Mind" : "Talk"}
            </div>
            <h1 className="display-3">{track.title}</h1>
            <p className="mt-2 reading text-[17px] text-[var(--color-fg-muted)]">
              {track.question}
            </p>
          </div>
          <Ring value={(done / total) * 100} size={60} stroke={6} className="shrink-0 mb-1">
            <span className="text-[13.5px] font-bold tabular-nums">
              {done}
              <span className="text-[var(--color-fg-subtle)]">/{total}</span>
            </span>
          </Ring>
        </div>
      </div>

      {skipped > 0 && (
        <div className="card px-5 py-3.5 mb-7 flex items-center gap-3">
          <SkipForward className="w-[18px] h-[18px] text-[var(--color-brand-600)] shrink-0" strokeWidth={2.25} />
          <p className="text-[14.5px] text-[var(--color-fg-muted)]">
            You skipped {skipped} {skipped === 1 ? "step" : "steps"} on this track. They
            are still here, marked below.
          </p>
        </div>
      )}

      {/* Units */}
      <div className="space-y-8">
        {track.units.map((unit, unitIndex) => (
          <section key={unit.slug}>
            <div className="flex items-baseline gap-3 mb-4">
              <span className="eyebrow">Unit {unitIndex + 1}</span>
              <span className="h-px flex-1 bg-[var(--color-border)]" />
            </div>

            <h2 className="text-[19px] font-semibold tracking-[-0.02em]">{unit.title}</h2>
            <p className="mt-1 mb-5 text-[14.5px] text-[var(--color-fg-subtle)]">
              {unit.summary}
            </p>

            <div className="relative">
              <div
                className="absolute left-[23px] top-8 bottom-8 w-[2.5px] rounded-full bg-[var(--color-surface-2)]"
                aria-hidden
              />
              <ol className="relative space-y-3">
                {unit.steps.map((step, i) => (
                  <StepRow
                    key={i}
                    step={step}
                    stepKeyValue={stepKey(slug, unit.slug, i)}
                    state={progress.get(stepKey(slug, unit.slug, i))}
                  />
                ))}
              </ol>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function StepRow({
  step,
  stepKeyValue,
  state,
}: {
  step: Step;
  stepKeyValue: string;
  state: StepState | undefined;
}) {
  const done = state === "done";
  const skipped = state === "skipped";

  const meta = describe(step);
  if (!meta) return null;

  return (
    <li className="flex gap-4 items-start">
      {/* Node */}
      <span
        className={cx(
          "node shrink-0 w-12 h-12 z-10",
          done && "node-done",
          skipped && "bg-[var(--color-brand-50)] text-[var(--color-brand-600)] shadow-[0_4px_0_0_var(--color-brand-200)]",
          !done && !skipped && "node-current",
        )}
      >
        {done ? (
          <Check className="w-5 h-5" strokeWidth={3.25} />
        ) : skipped ? (
          <SkipForward className="w-[18px] h-[18px]" strokeWidth={2.75} />
        ) : (
          <meta.icon className="w-[18px] h-[18px]" strokeWidth={2.5} />
        )}
      </span>

      <div className={cx("card flex-1 min-w-0 overflow-hidden", skipped && "opacity-75")}>
        <div className="px-4 py-3.5 flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="eyebrow">{meta.kicker}</span>
              {skipped && (
                <span className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-600)]">
                  Skipped
                </span>
              )}
            </div>
            <p className="text-[15px] font-semibold tracking-[-0.01em] leading-snug mt-0.5">
              {meta.title}
            </p>
            {meta.detail && (
              <p className="mt-1 text-[13.5px] text-[var(--color-fg-muted)] leading-snug">
                {meta.detail}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {step.kind === "practice" ? (
              <form action={beginSession}>
                <input type="hidden" name="source" value="library" />
                <input type="hidden" name="personaKey" value={step.personaKey} />
                <input type="hidden" name="hostility" value={step.hostility} />
                <input type="hidden" name="difficulty" value="live" />
                <Button type="submit" size="sm">
                  <Mic className="w-4 h-4" strokeWidth={2.5} />
                  {skipped ? "Do it now" : "Start"}
                </Button>
              </form>
            ) : (
              <Link href={meta.href!} className="press press-secondary inline-flex items-center h-10 px-4 text-[14px]">
                {done ? "Again" : "Open"}
              </Link>
            )}

            {/* Mark done / skip */}
            {!done ? (
              <>
                <form action={setStep}>
                  <input type="hidden" name="key" value={stepKeyValue} />
                  <input type="hidden" name="state" value="done" />
                  <button
                    type="submit"
                    title="Mark done"
                    className="grid place-items-center w-10 h-10 rounded-[var(--radius-control)] text-[var(--color-fg-subtle)] hover:text-[var(--color-success)] hover:bg-[var(--color-success-bg)] transition-colors"
                  >
                    <Check className="w-[18px] h-[18px]" strokeWidth={2.5} />
                  </button>
                </form>
                {!skipped && step.kind === "practice" && (
                  <form action={setStep}>
                    <input type="hidden" name="key" value={stepKeyValue} />
                    <input type="hidden" name="state" value="skipped" />
                    <button
                      type="submit"
                      title="Skip for now — you can come back"
                      className="grid place-items-center w-10 h-10 rounded-[var(--radius-control)] text-[var(--color-fg-subtle)] hover:text-[var(--color-brand-600)] hover:bg-[var(--color-brand-50)] transition-colors"
                    >
                      <SkipForward className="w-[18px] h-[18px]" strokeWidth={2.5} />
                    </button>
                  </form>
                )}
              </>
            ) : (
              <form action={setStep}>
                <input type="hidden" name="key" value={stepKeyValue} />
                <input type="hidden" name="state" value="skipped" />
                <button
                  type="submit"
                  title="Unmark"
                  className="grid place-items-center w-10 h-10 rounded-[var(--radius-control)] text-[var(--color-fg-subtle)] hover:text-[var(--color-fg)] transition-colors"
                >
                  <RotateCcw className="w-[18px] h-[18px]" strokeWidth={2.5} />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

function describe(step: Step) {
  if (step.kind === "read") {
    const essay = getEssay(step.slug);
    if (!essay) return null;
    return {
      icon: BookOpen,
      kicker: `Read · ${essay.readingMinutes} min`,
      title: essay.title,
      detail: essay.standfirst,
      href: `/library/read/${step.slug}`,
    };
  }

  if (step.kind === "drill") {
    const drill = getDrill(step.id);
    if (!drill) return null;
    return {
      icon: Zap,
      kicker: `Drill · ${drill.minutes} min`,
      title: drill.title,
      detail: drill.blurb,
      href: `/drills/${drill.id}`,
    };
  }

  const persona = LIBRARY_PERSONAS[step.personaKey as LibraryPersonaKey];
  return {
    icon: Mic,
    kicker: `Practice · hostility ${step.hostility}/5 · optional`,
    title: `Talk to ${persona?.name ?? "them"}`,
    detail: step.brief,
    href: undefined,
  };
}
