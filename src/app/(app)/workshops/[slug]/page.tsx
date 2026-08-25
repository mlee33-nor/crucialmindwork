import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, Check, Lock, Mic, Play, Zap } from "lucide-react";

import { Artwork, Ring, type ArtKind } from "@/components/artwork";
import { Button, cx } from "@/components/ui";
import { getDrill } from "@/content/drills";
import { getEssay } from "@/content/essays";
import { WORKSHOPS, getWorkshop } from "@/content/workshops";
import { LIBRARY_PERSONAS, type LibraryPersonaKey } from "@/lib/persona/library";
import { requireUser } from "@/lib/auth";
import { getWorkshopProgress } from "@/lib/store";

import { beginSession } from "../../simulator/actions";
import { advanceLesson } from "./actions";

export const dynamic = "force-dynamic";

const ART: Record<string, ArtKind> = {
  "foundations-inner-game": "level",
  "hostile-interlocutor": "pressure",
  "meeting-the-family": "bridge",
  "upward-conversations": "shield",
  "holding-a-boundary": "split",
};

export function generateStaticParams() {
  return WORKSHOPS.filter((w) => w.available).map((w) => ({ slug: w.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: getWorkshop(slug)?.title ?? "Programme" };
}

/**
 * The lesson path.
 *
 * Lessons run down a spine as pressable nodes, and only the current one opens
 * to reveal its three steps — read, drill, run it. Showing all fifteen steps
 * of a five-lesson programme at once was most of what made this a wall of
 * text; showing one keeps the question simple, which is "what do I do next".
 */
export default async function WorkshopPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const workshop = getWorkshop(slug);
  if (!workshop || !workshop.available) notFound();

  const user = await requireUser();
  const rows = await getWorkshopProgress(user.id);
  const row = rows.find((r) => r.workshopSlug === slug);
  const current = row?.lessonIndex ?? 0;
  const complete = Boolean(row?.completedAt);
  const pct = complete ? 100 : (current / workshop.lessons.length) * 100;

  return (
    <div className="max-w-3xl mx-auto">
      <Link
        href="/workshops"
        className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[var(--color-fg-subtle)] hover:text-[var(--color-fg)] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={2.25} />
        Programmes
      </Link>

      <div className="card card-lit overflow-hidden mt-4 mb-10">
        <div className="relative h-[132px] bg-[var(--color-surface)]">
          <Artwork kind={ART[workshop.slug] ?? "level"} seed={workshop.slug.length} />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-elevated)] via-[var(--color-elevated)]/30 to-transparent" />
        </div>
        <div className="px-6 pb-6 -mt-4 relative flex items-end gap-5">
          <div className="min-w-0 flex-1">
            <h1 className="display-3">{workshop.title}</h1>
            <p className="mt-2 text-[14.5px] text-[var(--color-fg-muted)] leading-relaxed max-w-xl">
              {workshop.blurb}
            </p>
          </div>
          <Ring value={pct} size={62} stroke={6} className="shrink-0 mb-1">
            <span className="text-[14px] font-bold tabular-nums">
              {complete ? workshop.lessons.length : current}
              <span className="text-[var(--color-fg-subtle)]">/{workshop.lessons.length}</span>
            </span>
          </Ring>
        </div>
      </div>

      <div className="relative">
        <div
          className="absolute left-[31px] top-10 bottom-10 w-[3px] rounded-full bg-[var(--color-surface-2)]"
          aria-hidden
        />

        <ol className="relative space-y-4">
          {workshop.lessons.map((lesson, index) => {
            const state =
              complete || index < current ? "done" : index === current ? "current" : "locked";

            return (
              <li key={lesson.title} className="flex gap-5">
                <span
                  className={cx(
                    "node shrink-0 w-16 h-16 z-10 mt-1",
                    state === "done" && "node-done",
                    state === "current" && "node-current",
                    state === "locked" && "node-locked",
                  )}
                >
                  {state === "done" ? (
                    <Check className="w-7 h-7" strokeWidth={3.25} />
                  ) : state === "current" ? (
                    <Play className="w-6 h-6 ml-0.5" strokeWidth={2.75} fill="currentColor" />
                  ) : (
                    <Lock className="w-5 h-5" strokeWidth={2.5} />
                  )}
                </span>

                <div
                  className={cx(
                    "card flex-1 min-w-0 overflow-hidden",
                    state === "current" && "card-lit",
                    state === "locked" && "opacity-50",
                  )}
                >
                  <div className="px-5 py-4">
                    <div className="eyebrow mb-1">Lesson {index + 1}</div>
                    <h2 className="text-[17px] font-semibold tracking-[-0.02em]">
                      {lesson.title}
                    </h2>
                  </div>

                  {state === "current" && (
                    <div className="px-5 pb-5 space-y-4 border-t border-[var(--color-border)] pt-4">
                      <Step icon={BookOpen} label="Read">
                        {lesson.essays.map((s) => {
                          const essay = getEssay(s);
                          if (!essay) return null;
                          return (
                            <Chip key={s} href={`/library/read/${s}`}>
                              {essay.title}
                              <span className="text-[var(--color-fg-subtle)] ml-1.5">
                                {essay.readingMinutes}m
                              </span>
                            </Chip>
                          );
                        })}
                      </Step>

                      {lesson.drills.length > 0 && (
                        <Step icon={Zap} label="Drill">
                          {lesson.drills.map((id) => {
                            const drill = getDrill(id);
                            if (!drill) return null;
                            return (
                              <Chip key={id} href={drill.available ? `/drills/${id}` : undefined}>
                                {drill.title}
                                <span className="text-[var(--color-fg-subtle)] ml-1.5">
                                  {drill.available ? `${drill.minutes}m` : "soon"}
                                </span>
                              </Chip>
                            );
                          })}
                        </Step>
                      )}

                      {lesson.simulation && (
                        <Step icon={Mic} label="Run it">
                          <div className="w-full">
                            <p className="text-[14px] text-[var(--color-fg-muted)] leading-relaxed mb-3">
                              {lesson.simulation.brief}
                            </p>
                            <form
                              action={beginSession}
                              className="flex flex-wrap items-center gap-3"
                            >
                              <input type="hidden" name="source" value="library" />
                              <input
                                type="hidden"
                                name="personaKey"
                                value={lesson.simulation.personaKey ?? "raymond"}
                              />
                              <input
                                type="hidden"
                                name="hostility"
                                value={lesson.simulation.hostility}
                              />
                              <input type="hidden" name="difficulty" value="live" />
                              <Button type="submit" size="sm">
                                <Mic className="w-4 h-4" strokeWidth={2.5} />
                                Talk to{" "}
                                {
                                  LIBRARY_PERSONAS[
                                    (lesson.simulation.personaKey ?? "raymond") as LibraryPersonaKey
                                  ].name
                                }
                              </Button>
                              <span className="text-[13.5px] text-[var(--color-fg-subtle)]">
                                hostility {lesson.simulation.hostility}/5
                              </span>
                            </form>
                          </div>
                        </Step>
                      )}

                      <form action={advanceLesson} className="pt-1">
                        <input type="hidden" name="slug" value={workshop.slug} />
                        <input type="hidden" name="lessonIndex" value={index + 1} />
                        <input
                          type="hidden"
                          name="completed"
                          value={index + 1 >= workshop.lessons.length ? "1" : ""}
                        />
                        <Button type="submit" variant="secondary" size="sm" className="w-full">
                          {index + 1 >= workshop.lessons.length
                            ? "Finish programme"
                            : "Mark done · next lesson"}
                        </Button>
                      </form>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {complete && (
        <div className="card card-lit mt-8 p-7 text-center">
          <span className="inline-grid place-items-center w-14 h-14 rounded-full bg-[var(--color-success)] text-white mb-4 shadow-[var(--shadow-md)]">
            <Check className="w-7 h-7" strokeWidth={3} />
          </span>
          <h3 className="display-3">{workshop.title}</h3>
          <p className="mt-2 text-[15px] text-[var(--color-fg-muted)] max-w-md mx-auto leading-relaxed">
            Worth re-running the graded scenarios in a month. The measure of this is not
            whether you know it — it is whether it survives contact.
          </p>
          <Link href="/progress" className="mt-5 inline-block">
            <Button variant="secondary" size="sm">
              See what moved
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}

function Step({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof BookOpen;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <span className="grid place-items-center w-8 h-8 rounded-lg bg-[var(--color-brand-50)] shrink-0">
        <Icon className="w-4 h-4 text-[var(--color-brand-600)]" strokeWidth={2.25} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="eyebrow mb-2">{label}</div>
        <div className="flex flex-wrap gap-2">{children}</div>
      </div>
    </div>
  );
}

function Chip({ href, children }: { href?: string; children: React.ReactNode }) {
  const cls = "press press-secondary inline-flex items-center h-9 px-3.5 text-[13.5px]";
  return href ? (
    <Link href={href} className={cls}>
      {children}
    </Link>
  ) : (
    <span className={cx(cls, "opacity-50 pointer-events-none")}>{children}</span>
  );
}
