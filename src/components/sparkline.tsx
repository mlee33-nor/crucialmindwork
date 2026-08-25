import { cx } from "./ui";

/**
 * A minimal trend line.
 *
 * Dashboards live on these: a single number tells you where you are, a
 * sparkline tells you which way you are going, and the second is what people
 * actually come back to look at. §5.7 calls these the metrics users will
 * screenshot.
 */
export function Sparkline({
  points,
  className,
  tone = "brand",
  fill = true,
}: {
  points: number[];
  className?: string;
  tone?: "brand" | "success" | "signal" | "muted";
  fill?: boolean;
}) {
  if (points.length < 2) {
    return <div className={cx("h-8", className)} aria-hidden />;
  }

  const W = 120;
  const H = 32;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const range = max - min || 1;
  // Inset vertically so the stroke is never clipped at the extremes.
  const y = (v: number) => H - 3 - ((v - min) / range) * (H - 6);
  const x = (i: number) => (i / (points.length - 1)) * W;

  const line = points.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${W},${H} L0,${H} Z`;

  const stroke = {
    brand: "var(--color-brand-500)",
    success: "var(--color-success)",
    signal: "var(--color-signal)",
    muted: "var(--color-fg-subtle)",
  }[tone];

  const id = `spark-${tone}-${points.length}-${Math.round(points[0] ?? 0)}`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className={cx("w-full h-8 overflow-visible", className)}
      aria-hidden
    >
      {fill && (
        <>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
              <stop offset="100%" stopColor={stroke} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={area} fill={`url(#${id})`} />
        </>
      )}
      <path
        d={line}
        fill="none"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={x(points.length - 1)} cy={y(points[points.length - 1] ?? 0)} r="2.5" fill={stroke} />
    </svg>
  );
}

/**
 * Activity strip — one cell per day.
 *
 * Streaks live on drills only (§5.4). The simulator is never gamified, so this
 * counts drill days and nothing else.
 */
export function ActivityStrip({ days }: { days: boolean[] }) {
  return (
    <div className="flex gap-[3px]">
      {days.map((active, i) => (
        <span
          key={i}
          className={cx(
            "h-6 flex-1 rounded-[3px] transition-colors",
            active ? "grad-brand" : "bg-[var(--color-surface-2)]",
          )}
        />
      ))}
    </div>
  );
}
