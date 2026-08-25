import Link from "next/link";
import { Flame, Mic, TrendingDown, TrendingUp, Trophy } from "lucide-react";

import { Artwork, Ring, artFor } from "@/components/artwork";
import { Sparkline } from "@/components/sparkline";
import { Button, cx } from "@/components/ui";
import {
  DIMENSION_CRITERIA,
  DIMENSION_LABELS,
  innerDimensionSchema,
  outerDimensionSchema,
  type Dimension,
} from "@/lib/domain";
import { requireUser } from "@/lib/auth";
import { drillStreak, getProgress, listSessions } from "@/lib/store";

export const metadata = { title: "Progress" };
export const dynamic = "force-dynamic";

/**
 * Progress.
 *
 * §5.7 calls these the numbers users will screenshot, which sets the bar: the
 * headline figures have to be large and unambiguous, and every one of them has
 * to be traceable to a session you can open. Nothing here is estimated.
 *
 * Skills are shown as a mastery grid rather than a list of bars — the shape of
 * the grid tells you where you are strong at a glance, and each tile opens to
 * the criterion it was scored against.
 */
export default async function ProgressPage() {
  const user = await requireUser();
  const [progress, sessions, streak] = await Promise.all([
    getProgress(user.id),
    listSessions(user.id, 100),
    drillStreak(user.id),
  ]);

  const scored = sessions.filter((s) => s.overallScore !== null);

  if (!scored.length) {
    return (
      <div className="max-w-md mx-auto text-center py-20">
        <span className="inline-grid place-items-center w-20 h-20 rounded-full bg-[var(--color-surface-2)] mb-6">
          <Trophy className="w-9 h-9 text-[var(--color-fg-subtle)]" strokeWidth={1.75} />
        </span>
        <h1 className="display-3">Nothing to plot yet.</h1>
        <p className="mt-3 text-[15.5px] text-[var(--color-fg-muted)] leading-relaxed">
          Run a session and this fills up — a mastery level for each of the sixteen things
          you are scored on, and where they are heading.
        </p>
        <Link href="/simulator" className="inline-block mt-7">
          <Button size="lg">
            <Mic className="w-[18px] h-[18px]" strokeWidth={2.5} />
            Run a session
          </Button>
        </Link>
      </div>
    );
  }

  const series = [...scored].reverse().map((s) => s.overallScore ?? 0);
  const avg = Math.round(series.reduce((a, b) => a + b, 0) / series.length);
  const best = Math.round(Math.max(...series));
  const trend = delta(series);

  const outer = outerDimensionSchema.options;
  const inner = innerDimensionSchema.options;
  const withData = [...outer, ...inner].filter((d) => (progress.get(d)?.length ?? 0) > 0);
  const mastered = withData.filter((d) => avgOf(progress, d) >= 75).length;

  return (
    <>
      <header className="mb-8">
        <h1 className="heading">Progress</h1>
        <p className="mt-1.5 text-[15px] text-[var(--color-fg-subtle)]">
          Every number traces to a session you can open.
        </p>
      </header>

      {/* ── Headline ────────────────────────────────────────────────────── */}
      <div className="card card-lit overflow-hidden mb-8">
        <div className="grid sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--color-border)]">
          <Big label="Average" value={avg} accent trend={trend} />
          <Big label="Best" value={best} />
          <Big label="Sessions" value={scored.length} />
          <Big label="Streak" value={streak} icon={Flame} />
        </div>

        {series.length > 1 && (
          <div className="px-6 py-5 border-t border-[var(--color-border)]">
            <div className="eyebrow mb-3">Every scored session</div>
            <Sparkline points={series} className="h-16" />
          </div>
        )}
      </div>

      {/* ── Mastery grid ────────────────────────────────────────────────── */}
      <section className="mb-8">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="eyebrow">Skills</h2>
          <span className="text-[13.5px] text-[var(--color-fg-subtle)] tabular-nums">
            {mastered} of {withData.length} at mastery
          </span>
        </div>

        <div className="space-y-6">
          <Group title="Outer game" dims={outer} progress={progress} />
          <Group title="Inner game" dims={inner} progress={progress} note="Normalised so higher is always better." />
        </div>
      </section>

      {/* ── History ─────────────────────────────────────────────────────── */}
      <section>
        <h2 className="eyebrow mb-4">Every session</h2>
        <div className="card overflow-hidden">
          <ul className="divide-y divide-[var(--color-border)]">
            {sessions.map((s) => (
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
                        year: "numeric",
                      })}
                      {" · "}
                      {s.difficulty}
                      {s.hostilityAtRun ? ` · hostility ${s.hostilityAtRun}/5` : ""}
                    </span>
                  </span>
                  {s.status === "ended_by_safety" ? (
                    <span className="text-[13px] font-semibold text-[var(--color-signal)] shrink-0">
                      Stopped
                    </span>
                  ) : s.overallScore !== null ? (
                    <span className="text-[19px] font-bold tabular-nums shrink-0">
                      {Math.round(s.overallScore)}
                    </span>
                  ) : (
                    <span className="text-[var(--color-fg-subtle)] shrink-0">—</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

/* ── pieces ───────────────────────────────────────────────────────────── */

function Big({
  label,
  value,
  accent,
  trend,
  icon: Icon,
}: {
  label: string;
  value: number;
  accent?: boolean;
  trend?: number | null;
  icon?: typeof Flame;
}) {
  return (
    <div className="px-6 py-5">
      <div className="eyebrow mb-2">{label}</div>
      <div className="flex items-baseline gap-2">
        {Icon && <Icon className="w-5 h-5 text-[var(--color-signal)]" strokeWidth={2.5} />}
        <span
          className={cx(
            "text-[38px] font-bold tabular-nums tracking-[-0.035em] leading-none",
            accent && "grad-text",
          )}
        >
          {value}
        </span>
        {trend !== null && trend !== undefined && (
          <span
            className={cx(
              "inline-flex items-center gap-0.5 text-[13.5px] font-semibold",
              trend >= 0 ? "text-[var(--color-success)]" : "text-[var(--color-signal)]",
            )}
          >
            {trend >= 0 ? (
              <TrendingUp className="w-4 h-4" strokeWidth={2.5} />
            ) : (
              <TrendingDown className="w-4 h-4" strokeWidth={2.5} />
            )}
            {trend >= 0 ? "+" : ""}
            {trend}
          </span>
        )}
      </div>
    </div>
  );
}

function Group({
  title,
  dims,
  progress,
  note,
}: {
  title: string;
  dims: readonly Dimension[];
  progress: Map<Dimension, Array<{ value: number; at: Date }>>;
  note?: string;
}) {
  return (
    <div>
      <div className="flex items-center gap-3 mb-3">
        <span className="text-[13.5px] font-semibold text-[var(--color-fg-muted)]">{title}</span>
        <span className="h-px flex-1 bg-[var(--color-border)]" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {dims.map((d) => {
          const points = progress.get(d) ?? [];
          const has = points.length > 0;
          const value = has ? avgOf(progress, d) : 0;
          const s = points.map((p) => p.value);
          const change = s.length > 1 ? Math.round(value - (s[0] ?? value)) : 0;

          return (
            <details key={d} className={cx("card p-4 group", !has && "opacity-45")}>
              <summary className="cursor-pointer list-none">
                <div className="flex items-center gap-3">
                  <Ring value={value} size={44} stroke={5}>
                    <span className="text-[12.5px] font-bold tabular-nums">
                      {has ? Math.round(value) : "—"}
                    </span>
                  </Ring>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold leading-snug">
                      {DIMENSION_LABELS[d]}
                    </p>
                    {has ? (
                      <p
                        className={cx(
                          "text-[12.5px] font-medium tabular-nums",
                          change > 0
                            ? "text-[var(--color-success)]"
                            : change < 0
                              ? "text-[var(--color-signal)]"
                              : "text-[var(--color-fg-subtle)]",
                        )}
                      >
                        {change > 0 ? "+" : ""}
                        {change || "no change"} · {points.length} run
                        {points.length === 1 ? "" : "s"}
                      </p>
                    ) : (
                      <p className="text-[12.5px] text-[var(--color-fg-subtle)]">no data</p>
                    )}
                  </div>
                </div>
              </summary>
              <p className="mt-3 text-[13px] text-[var(--color-fg-muted)] leading-relaxed">
                {DIMENSION_CRITERIA[d]}
              </p>
            </details>
          );
        })}
      </div>

      {note && <p className="mt-3 text-[13px] text-[var(--color-fg-subtle)]">{note}</p>}
    </div>
  );
}

/* ── helpers ──────────────────────────────────────────────────────────── */

function avgOf(
  progress: Map<Dimension, Array<{ value: number; at: Date }>>,
  d: Dimension,
): number {
  const points = progress.get(d) ?? [];
  if (!points.length) return 0;
  const recent = points.slice(-5);
  return recent.reduce((a, p) => a + p.value, 0) / recent.length;
}

function delta(series: number[]): number | null {
  if (series.length < 4) return null;
  const recent = series.slice(-Math.min(5, Math.floor(series.length / 2)));
  const older = series.slice(0, series.length - recent.length);
  if (!older.length) return null;
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  return Math.round(mean(recent) - mean(older));
}
