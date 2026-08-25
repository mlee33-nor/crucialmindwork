import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Brain,
  CalendarClock,
  Check,
  Flame,
  MessagesSquare,
  Mic,
  Pause,
  Play,
  Quote,
  SkipForward,
  Target,
  TrendingDown,
  TrendingUp,
  Zap,
} from "lucide-react";

import { Artwork, Ring, artFor, type ArtKind } from "@/components/artwork";
import { Sparkline } from "@/components/sparkline";
import { Button, cx } from "@/components/ui";
import { DRILLS, getDrill } from "@/content/drills";
import {
  SECTIONS,
  nextStep,
  skippedStepsDetail,
  tally,
  tracksIn,
  type NextStep,
} from "@/content/curriculum";
import { getEssay } from "@/content/essays";
import { LIBRARY_PERSONAS, type LibraryPersonaKey } from "@/lib/persona/library";
import { DIMENSION_LABELS, type Dimension } from "@/lib/domain";
import { requireUser } from "@/lib/auth";
import {
  checkCooldown,
  drillStreak,
  getCurriculumProgress,
  getProgress,
  latestSituation,
  listDrillAttempts,
  listSessions,
} from "@/lib/store";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

/**
 * Home.
 *
 * The rule here is that nothing important is conditional on history. An
 * account with no sessions, no drills and no streak used to collapse this page
 * to a headline and two empty boxes — which reads as a broken product rather
 * than a new one. So the curriculum panels render the same on day zero as on
 * day ninety: the path is always there, the idea of the day is always there,
 * and the analytics fill in underneath as they earn their place.
 *
 * Ordering is deliberate: what to do next, what you set aside, the path
 * itself, then evidence and diagnostics.
 */
export default async function DashboardPage() {
  const user = await requireUser();

  const [situation, sessions, progress, curriculum, streak, cooldown, drills] =
    await Promise.all([
      latestSituation(user.id),
      listSessions(user.id, 40),
      getProgress(user.id),
      getCurriculumProgress(user.id),
      drillStreak(user.id),
      checkCooldown(user.id),
      listDrillAttempts(user.id, 120),
    ]);

  const scored = sessions.filter((s) => s.overallScore !== null);
  const series = [...scored].reverse().map((s) => s.overallScore ?? 0);
  const avg = series.length ? Math.round(series.reduce((a, b) => a + b, 0) / series.length) : null;
  const trend = delta(series);

  const upNext = nextStep(curriculum);
  const skipped = skippedStepsDetail(curriculum);
  const doneCount = [...curriculum.values()].filter((s) => s === "done").length;

  const weakest = rank(progress).slice(0, 4);
  const days = last14(drills.map((d) => new Date(d.createdAt)));
  const openDrills = DRILLS.filter((d) => d.available);
  const todays = openDrills[new Date().getDate() % openDrills.length]!;

  const idea = ideaOfTheDay(upNext);
  const next = pickNext({
    hasSituation: Boolean(situation),
    inCooldown: cooldown.blocked,
    hasSessions: sessions.length > 0,
    upNext,
  });

  return (
    <>
      {/* ── Streak strip ────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3 mb-7">
        <Stat icon={Flame} value={streak} label={streak === 1 ? "day" : "days"} tone="signal" />
        <Stat icon={Check} value={doneCount} label="steps done" />
        <Stat
          icon={Mic}
          value={sessions.filter((s) => s.status === "completed").length}
          label="sessions"
        />
        <Stat icon={Zap} value={drills.length} label="drills" />
        {avg !== null && (
          <Stat
            icon={trend !== null && trend < 0 ? TrendingDown : TrendingUp}
            value={avg}
            label="avg score"
            tone={trend !== null && trend < 0 ? "signal" : "success"}
          />
        )}
        <div className="flex-1" />
        <div className="hidden sm:flex gap-[3px]" aria-label="Last 14 days">
          {days.map((on, i) => (
            <span
              key={i}
              className={cx(
                "w-2.5 h-7 rounded-[3px]",
                on ? "bg-[var(--color-brand-500)]" : "bg-[var(--color-surface-2)]",
              )}
            />
          ))}
        </div>
      </div>

      {cooldown.blocked && cooldown.until && (
        <div className="card mb-6 px-5 py-4 flex items-start gap-3 bg-[var(--color-signal-bg)]">
          <Pause className="w-5 h-5 text-[var(--color-signal)] mt-0.5 shrink-0" strokeWidth={2.5} />
          <p className="text-[14.5px] leading-relaxed">
            <span className="font-semibold">
              Simulator paused until{" "}
              {cooldown.until.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.
            </span>{" "}
            <span className="text-[var(--color-fg-muted)]">
              Several hostile sessions close together. Reading and drills stay open.
            </span>
          </p>
        </div>
      )}

      {/* ── The one big thing ───────────────────────────────────────────── */}
      <Link href={next.href} className="block mb-6 group">
        <div className="card card-lit card-hover overflow-hidden flex flex-col sm:flex-row">
          <div className="relative sm:w-[240px] h-[140px] sm:h-auto shrink-0 bg-[var(--color-surface)]">
            <Artwork kind={next.art} seed={7} />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[var(--color-elevated)] hidden sm:block" />
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-elevated)] to-transparent sm:hidden" />
          </div>

          <div className="flex-1 min-w-0 p-6 flex items-center gap-5">
            <div className="min-w-0 flex-1">
              <div className="eyebrow mb-2">{next.kicker}</div>
              <h2 className="display-3 leading-tight">{next.title}</h2>
              {next.sub && (
                <p className="mt-2 text-[14.5px] text-[var(--color-fg-muted)]">{next.sub}</p>
              )}
            </div>
            <span className="node node-current w-16 h-16 shrink-0">
              <Play className="w-6 h-6 ml-0.5" strokeWidth={2.75} fill="currentColor" />
            </span>
          </div>
        </div>
      </Link>

      {/* ── Skipped, still on the roadmap ───────────────────────────────── */}
      {skipped.length > 0 && (
        <section className="card px-5 py-4 mb-6">
          <div className="flex items-start gap-3">
            <SkipForward
              className="w-[18px] h-[18px] text-[var(--color-brand-600)] mt-0.5 shrink-0"
              strokeWidth={2.5}
            />
            <div className="min-w-0 flex-1">
              <p className="text-[14.5px]">
                <span className="font-semibold">
                  {skipped.length} practice {skipped.length === 1 ? "step" : "steps"} set aside.
                </span>{" "}
                <span className="text-[var(--color-fg-muted)]">
                  Still on your roadmap — take them whenever you are ready.
                </span>
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {skipped.slice(0, 4).map((s) => (
                  <Link
                    key={s.step.key}
                    href={`/library/${s.track.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1 text-[13px] font-medium hover:border-[var(--color-brand-300)] hover:text-[var(--color-brand-600)] transition-colors"
                  >
                    {s.track.title}
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />
                  </Link>
                ))}
                {skipped.length > 4 && (
                  <span className="inline-flex items-center px-2 py-1 text-[13px] text-[var(--color-fg-subtle)]">
                    +{skipped.length - 4} more
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="grid lg:grid-cols-[1.5fr_1fr] gap-6">
        <div className="space-y-6">
          {/* ── The path ────────────────────────────────────────────────── */}
          {SECTIONS.map((section) => {
            const Icon = section.id === "mind" ? Brain : MessagesSquare;
            const tracks = tracksIn(section.id).map((t) => tally(t, curriculum));
            const total = tracks.reduce((n, t) => n + t.total, 0);
            const done = tracks.reduce((n, t) => n + t.done, 0);

            return (
              <section key={section.id} className="card overflow-hidden">
                <div className="flex items-center gap-3.5 px-5 pt-4 pb-3.5">
                  <span className="grid place-items-center w-9 h-9 rounded-xl grad-brand shrink-0">
                    <Icon className="w-[18px] h-[18px] text-white" strokeWidth={2.25} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[16px] font-semibold tracking-[-0.015em] leading-none">
                      {section.title}
                    </h2>
                    <p className="mt-1 text-[13px] text-[var(--color-fg-subtle)] truncate">
                      {section.tagline}
                    </p>
                  </div>
                  <span className="text-[13px] font-semibold tabular-nums text-[var(--color-fg-subtle)] shrink-0">
                    {done}/{total}
                  </span>
                </div>

                <div className="divide-y divide-[var(--color-border)] border-t border-[var(--color-border)]">
                  {tracks.map(({ track, done: d, total: t, skipped: sk, pct }) => (
                    <Link
                      key={track.slug}
                      href={`/library/${track.slug}`}
                      className="flex items-center gap-4 px-5 py-3 hover:bg-[var(--color-surface)] transition-colors group"
                    >
                      <Ring value={pct} size={38} stroke={4} className="shrink-0">
                        <span className="text-[10.5px] font-bold tabular-nums">{d}</span>
                      </Ring>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14.5px] font-medium truncate group-hover:text-[var(--color-brand-600)] transition-colors">
                          {track.title}
                        </span>
                        <span className="block text-[13px] text-[var(--color-fg-subtle)] truncate">
                          {track.question}
                        </span>
                      </span>
                      {sk > 0 && (
                        <span className="shrink-0 inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--color-brand-600)]">
                          <SkipForward className="w-3.5 h-3.5" strokeWidth={2.5} />
                          {sk}
                        </span>
                      )}
                      <span className="shrink-0 text-[12.5px] tabular-nums text-[var(--color-fg-subtle)]">
                        {d}/{t}
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}

          {/* ── Sessions ────────────────────────────────────────────────── */}
          <Panel
            title="Recent sessions"
            href={sessions.length ? "/progress" : undefined}
            action="All"
          >
            {sessions.length === 0 ? (
              <div className="px-5 pb-6">
                <p className="text-[14.5px] text-[var(--color-fg-subtle)] mb-4">
                  Nothing yet. The debrief is where the learning happens.
                </p>
                <Link href="/simulator">
                  <Button size="sm">
                    <Mic className="w-4 h-4" strokeWidth={2.5} />
                    Run your first
                  </Button>
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {sessions.slice(0, 5).map((s) => (
                  <li key={s.id}>
                    <Link
                      href={`/simulator/${s.id}/debrief`}
                      className="flex items-center gap-4 px-5 py-3.5 hover:bg-[var(--color-surface)] transition-colors group"
                    >
                      <span className="w-11 h-11 rounded-xl overflow-hidden shrink-0 bg-[var(--color-surface)]">
                        <Artwork kind={artFor(s.id)} seed={s.id.length} />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-[14.5px] font-medium truncate group-hover:text-[var(--color-brand-600)] transition-colors">
                          {s.headline ?? "Not scored"}
                        </span>
                        <span className="block text-[13px] text-[var(--color-fg-subtle)]">
                          {new Date(s.startedAt).toLocaleDateString([], {
                            day: "numeric",
                            month: "short",
                          })}
                          {s.hostilityAtRun ? ` · hostility ${s.hostilityAtRun}/5` : ""}
                        </span>
                      </span>
                      {s.overallScore !== null && (
                        <span className="text-[19px] font-bold tabular-nums shrink-0">
                          {Math.round(s.overallScore)}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          {/* ── Idea of the day ─────────────────────────────────────────── */}
          {idea && (
            <section className="card card-lit overflow-hidden">
              <div className="px-5 pt-4 pb-3 flex items-center justify-between">
                <h2 className="eyebrow">Carry this today</h2>
                <Quote className="w-4 h-4 text-[var(--color-brand-400)]" strokeWidth={2.25} />
              </div>
              <div className="px-5 pb-5">
                <blockquote className="reading text-[17px] leading-[1.5] font-medium tracking-[-0.015em]">
                  {idea.pullQuote}
                </blockquote>
                <Link
                  href={`/library/read/${idea.slug}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--color-brand-600)] hover:underline"
                >
                  <BookOpen className="w-4 h-4" strokeWidth={2.25} />
                  {idea.title}
                  <span className="text-[var(--color-fg-subtle)]">· {idea.readingMinutes} min</span>
                </Link>
              </div>
            </section>
          )}

          {/* ── What you are working on ─────────────────────────────────── */}
          {situation?.profileJson && (
            <Panel title="What you are working on" href="/prep" action="Prep">
              <div className="px-5 pb-5">
                <div className="flex items-start gap-3">
                  <Target
                    className="w-[18px] h-[18px] text-[var(--color-brand-600)] mt-0.5 shrink-0"
                    strokeWidth={2.25}
                  />
                  <p className="reading text-[14.5px] leading-relaxed text-[var(--color-fg-muted)]">
                    {situation.profileJson.summary}
                  </p>
                </div>
                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  <Tag>{situation.profileJson.counterpartRole}</Tag>
                  {situation.profileJson.counterpartTactics.slice(0, 3).map((t) => (
                    <Tag key={t}>{t.replace(/-/g, " ")}</Tag>
                  ))}
                </div>
                {situation.realConversationDate && (
                  <div className="mt-4 pt-4 border-t border-[var(--color-border)] flex items-center gap-2.5">
                    <CalendarClock
                      className="w-[18px] h-[18px] text-[var(--color-signal)]"
                      strokeWidth={2.25}
                    />
                    <span className="text-[16px] font-semibold tracking-[-0.015em]">
                      {countdown(situation.realConversationDate)}
                    </span>
                  </div>
                )}
              </div>
            </Panel>
          )}

          {/* ── Today's drill ───────────────────────────────────────────── */}
          <Panel title="Today's drill">
            <div className="px-5 pb-5">
              <div className="h-[92px] rounded-xl overflow-hidden bg-[var(--color-surface)] mb-4">
                <Artwork kind={artFor(todays.id)} seed={todays.id.length} />
              </div>
              <p className="text-[16px] font-semibold tracking-[-0.015em]">{todays.title}</p>
              <p className="mt-1 text-[13.5px] text-[var(--color-fg-subtle)]">
                {DIMENSION_LABELS[todays.dimension]} · {todays.minutes} min
              </p>
              <Link href={`/drills/${todays.id}`} className="block mt-4">
                <Button size="sm" className="w-full">
                  <Flame className="w-4 h-4" strokeWidth={2.5} />
                  {streak > 0 ? `Keep the ${streak}-day streak` : "Start a streak"}
                </Button>
              </Link>
            </div>
          </Panel>

          {/* ── Weakest skills ──────────────────────────────────────────── */}
          {weakest.length > 0 && (
            <Panel title="Needs work" href="/progress" action="All">
              <div className="px-5 pb-5 space-y-3.5">
                {weakest.map(({ dimension, value, series: s }) => (
                  <div key={dimension} className="flex items-center gap-3">
                    <span className="flex-1 min-w-0 text-[14px] font-medium truncate">
                      {DIMENSION_LABELS[dimension]}
                    </span>
                    <span className="w-16 shrink-0">
                      <Sparkline points={s} tone="signal" fill={false} />
                    </span>
                    <span className="w-8 text-right text-[15px] font-bold tabular-nums shrink-0">
                      {Math.round(value)}
                    </span>
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}

/* ── pieces ───────────────────────────────────────────────────────────── */

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full bg-[var(--color-surface-2)] px-2.5 py-1 text-[12.5px] font-medium capitalize text-[var(--color-fg-muted)]">
      {children}
    </span>
  );
}

function Stat({
  icon: Icon,
  value,
  label,
  tone = "brand",
}: {
  icon: typeof Flame;
  value: number;
  label: string;
  tone?: "brand" | "signal" | "success";
}) {
  const colour = {
    brand: "text-[var(--color-brand-600)]",
    signal: "text-[var(--color-signal)]",
    success: "text-[var(--color-success)]",
  }[tone];
  return (
    <div className="card px-4 py-2.5 flex items-center gap-2.5">
      <Icon className={cx("w-[18px] h-[18px]", colour)} strokeWidth={2.5} />
      <span className="text-[19px] font-bold tabular-nums leading-none">{value}</span>
      <span className="text-[13.5px] text-[var(--color-fg-subtle)]">{label}</span>
    </div>
  );
}

function Panel({
  title,
  href,
  action,
  children,
}: {
  title: string;
  href?: string;
  action?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <h2 className="eyebrow">{title}</h2>
        {href && action && (
          <Link
            href={href}
            className="text-[13.5px] font-medium text-[var(--color-brand-600)] hover:underline"
          >
            {action}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/* ── helpers ──────────────────────────────────────────────────────────── */

/**
 * A pull-quote to carry into the day.
 *
 * Taken from the essay the path is heading towards rather than at random, so
 * it previews the next step instead of reading like a fortune cookie.
 */
function ideaOfTheDay(upNext: NextStep | null) {
  if (upNext?.step.kind === "read") {
    const essay = getEssay(upNext.step.slug);
    if (essay) return essay;
  }
  const reads = upNext
    ? upNext.track.units.flatMap((u) => u.steps).filter((s) => s.kind === "read")
    : [];
  for (const r of reads) {
    if (r.kind !== "read") continue;
    const essay = getEssay(r.slug);
    if (essay) return essay;
  }
  return null;
}

function delta(series: number[]): number | null {
  if (series.length < 4) return null;
  const recent = series.slice(-Math.min(5, Math.floor(series.length / 2)));
  const older = series.slice(0, series.length - recent.length);
  if (!older.length) return null;
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  return Math.round(mean(recent) - mean(older));
}

function rank(progress: Map<Dimension, Array<{ value: number; at: Date }>>) {
  return [...progress.entries()]
    .filter(([, p]) => p.length > 0)
    .map(([dimension, p]) => {
      const series = p.map((x) => x.value);
      const recent = series.slice(-5);
      return { dimension, value: recent.reduce((a, b) => a + b, 0) / recent.length, series };
    })
    .sort((a, b) => a.value - b.value);
}

function last14(dates: Date[]): boolean[] {
  const set = new Set(dates.map((d) => d.toISOString().slice(0, 10)));
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - i));
    return set.has(d.toISOString().slice(0, 10));
  });
}

function countdown(date: string): string {
  const days = Math.ceil((new Date(date).getTime() - Date.now()) / 86_400_000);
  if (days < 0) return "It has passed";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `${days} days away`;
}

/**
 * The single largest pressable thing on the page.
 *
 * Onboarding and cooldown win outright because they are gates. Otherwise this
 * follows the curriculum, which means it keeps pointing somewhere real for the
 * whole life of the account rather than dead-ending once a workshop is done.
 */
function pickNext(args: {
  hasSituation: boolean;
  inCooldown: boolean;
  hasSessions: boolean;
  upNext: NextStep | null;
}): { kicker: string; title: string; sub?: string; href: string; art: ArtKind } {
  if (!args.hasSituation) {
    return {
      kicker: "Start here",
      title: "What conversation are you dreading?",
      sub: "Describe it once. You will be talking to them in ninety seconds.",
      href: "/onboarding",
      art: "level",
    };
  }

  if (args.inCooldown) {
    return {
      kicker: "While you wait",
      title: "Read something instead",
      sub: "The simulator reopens shortly.",
      href: "/library",
      art: "quiet",
    };
  }

  if (args.upNext) {
    const { step, track, unitTitle } = args.upNext;
    const where = `${track.title} · ${unitTitle}`;

    if (step.kind === "read") {
      const essay = getEssay(step.slug);
      return {
        kicker: `Continue · ${track.section === "mind" ? "Mind" : "Talk"}`,
        title: essay?.title ?? unitTitle,
        sub: essay ? `${where} · ${essay.readingMinutes} min read` : where,
        href: `/library/read/${step.slug}`,
        art: artFor(track.slug),
      };
    }

    if (step.kind === "drill") {
      const drill = getDrill(step.id);
      return {
        kicker: "Continue · Drill",
        title: drill?.title ?? "Drill",
        sub: drill ? `${where} · ${drill.minutes} min` : where,
        href: `/drills/${step.id}`,
        art: "pressure",
      };
    }

    const persona = LIBRARY_PERSONAS[step.personaKey as LibraryPersonaKey];
    return {
      kicker: "Continue · Practice",
      title: `Talk to ${persona?.name ?? "them"}`,
      sub: `${where} · optional, and skippable`,
      href: `/library/${track.slug}`,
      art: "pressure",
    };
  }

  if (!args.hasSessions) {
    return {
      kicker: "Next",
      title: "Have the conversation once, in private",
      sub: "Reading cannot do this part for you.",
      href: "/simulator",
      art: "pressure",
    };
  }

  return {
    kicker: "You have finished the path",
    title: "Run it again at higher hostility",
    sub: "The reading is done. Only pressure teaches the rest.",
    href: "/simulator",
    art: "level",
  };
}
