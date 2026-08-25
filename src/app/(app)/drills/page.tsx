import Link from "next/link";
import { Clock, Flame, Lock } from "lucide-react";

import { Card, cx } from "@/components/ui";
import { DRILLS } from "@/content/drills";
import { DIMENSION_LABELS } from "@/lib/domain";
import { requireUser } from "@/lib/auth";
import { drillStreak, listDrillAttempts } from "@/lib/store";

export const metadata = { title: "Drills" };
export const dynamic = "force-dynamic";

/**
 * A list you scan, not a set of pitches.
 *
 * Every drill previously carried a blurb explaining itself. Eight of those is
 * two hundred words to choose a two-minute exercise. What actually helps you
 * pick is what it trains, how long it takes, and how you have done at it
 * before — so that is what the row shows.
 */
export default async function DrillsPage() {
  const user = await requireUser();
  const [attempts, streak] = await Promise.all([
    listDrillAttempts(user.id, 200),
    drillStreak(user.id),
  ]);

  const stats = new Map<string, { count: number; best: number }>();
  for (const a of attempts) {
    const prev = stats.get(a.drillType) ?? { count: 0, best: 0 };
    stats.set(a.drillType, {
      count: prev.count + 1,
      best: Math.max(prev.best, a.score ?? 0),
    });
  }

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4 mb-9">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.03em] leading-none">Drills</h1>
          <p className="mt-2 text-[14.5px] text-[var(--color-fg-subtle)]">
            Two to five minutes each · {attempts.length} completed
          </p>
        </div>
        {streak > 0 && (
          <div className="flex items-center gap-2.5">
            <Flame className="w-5 h-5 text-[var(--color-signal)]" strokeWidth={2.25} />
            <span className="text-[24px] font-semibold tabular-nums leading-none">{streak}</span>
            <span className="text-[14px] text-[var(--color-fg-subtle)]">day streak</span>
          </div>
        )}
      </header>

      <Card className="overflow-hidden">
        <ol className="divide-y divide-[var(--color-border)]">
          {DRILLS.map((drill) => {
            const s = stats.get(drill.dbType);
            const row = (
              <>
                <span className="flex-1 min-w-0">
                  <span
                    className={cx(
                      "block text-[15.5px] font-medium truncate",
                      drill.available && "group-hover:text-[var(--color-brand-600)] transition-colors",
                    )}
                  >
                    {drill.title}
                  </span>
                  <span className="block text-[13.5px] text-[var(--color-fg-subtle)] truncate">
                    {DIMENSION_LABELS[drill.dimension]}
                  </span>
                </span>

                <span className="shrink-0 w-24 text-right text-[13.5px] tabular-nums text-[var(--color-fg-subtle)]">
                  {s ? `${s.count} · best ${Math.round(s.best)}` : "—"}
                </span>

                <span className="shrink-0 w-14 inline-flex items-center justify-end gap-1 text-[13.5px] tabular-nums text-[var(--color-fg-subtle)]">
                  {drill.available ? (
                    <>
                      <Clock className="w-3.5 h-3.5" strokeWidth={2} />
                      {drill.minutes}
                    </>
                  ) : (
                    <Lock className="w-3.5 h-3.5" strokeWidth={2} />
                  )}
                </span>
              </>
            );

            return (
              <li key={drill.id}>
                {drill.available ? (
                  <Link
                    href={`/drills/${drill.id}`}
                    className="group flex items-center gap-4 px-5 py-3.5 hover:bg-[var(--color-surface)] transition-colors"
                  >
                    {row}
                  </Link>
                ) : (
                  <div className="flex items-center gap-4 px-5 py-3.5 opacity-45">{row}</div>
                )}
              </li>
            );
          })}
        </ol>
      </Card>

      <p className="mt-5 text-[13.5px] text-[var(--color-fg-subtle)]">
        Streaks count drills only. The simulator is never gamified.
      </p>
    </>
  );
}
