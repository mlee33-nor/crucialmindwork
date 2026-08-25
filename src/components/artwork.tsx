import { cx } from "./ui";

/**
 * Generated artwork, one piece per topic.
 *
 * The library asked for imagery and there is no honest way to get it: stock
 * photography of people mid-argument is uniformly terrible, and a product
 * about a hostile father-in-law illustrated with a smiling model in a
 * conference room would undercut everything the writing is doing.
 *
 * So the art is drawn rather than sourced, and it is drawn from the ideas:
 * two circles finding a level, a shape breaking apart, a figure holding
 * position while pressure bends around it. Each essay gets one deterministically
 * from its slug, so the same piece always belongs to the same idea and the
 * library becomes visually memorable rather than a wall of type.
 */

export type ArtKind =
  | "level"      // two marks finding the same height — the product's thesis
  | "pressure"   // a form holding shape under load
  | "split"      // separation of tasks
  | "spiral"     // a story running away with itself
  | "shield"     // safety
  | "bridge"     // shared purpose
  | "echo"       // patterns repeating
  | "quiet";     // silence, the pause

const KINDS: ArtKind[] = ["level", "pressure", "split", "spiral", "shield", "bridge", "echo", "quiet"];

/** Stable per-slug choice, so a given essay always wears the same face. */
export function artFor(slug: string): ArtKind {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  return KINDS[hash % KINDS.length]!;
}

/*
 * Every pair sits inside the violet-to-pink arc. Two hues that close means no
 * pairing can produce the muddy band you get when a warm and a cool accent
 * meet mid-gradient, so the artwork reads as one family across the library
 * rather than eight unrelated illustrations.
 */
const PALETTES: Record<ArtKind, [string, string]> = {
  level: ["var(--color-brand-400)", "var(--color-accent-lilac)"],
  pressure: ["var(--color-accent-pink)", "var(--color-brand-500)"],
  split: ["var(--color-brand-500)", "var(--color-brand-300)"],
  spiral: ["var(--color-accent-lilac)", "var(--color-brand-600)"],
  shield: ["var(--color-brand-600)", "var(--color-accent-pink)"],
  bridge: ["var(--color-brand-400)", "var(--color-accent-pink)"],
  echo: ["var(--color-brand-600)", "var(--color-brand-300)"],
  quiet: ["var(--color-brand-300)", "var(--color-accent-lilac)"],
};

export function Artwork({
  kind,
  className,
  seed = 0,
}: {
  kind: ArtKind;
  className?: string;
  seed?: number;
}) {
  const [a, b] = PALETTES[kind];
  const id = `art-${kind}-${seed}`;

  return (
    <svg
      viewBox="0 0 160 120"
      className={cx("w-full h-full", className)}
      aria-hidden
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={a} />
          <stop offset="100%" stopColor={b} />
        </linearGradient>
        <radialGradient id={`${id}-r`} cx="50%" cy="40%">
          <stop offset="0%" stopColor={a} stopOpacity="0.35" />
          <stop offset="100%" stopColor={b} stopOpacity="0.05" />
        </radialGradient>
      </defs>

      <rect width="160" height="120" fill={`url(#${id}-r)`} />
      <Shape kind={kind} id={id} />
    </svg>
  );
}

function Shape({ kind, id }: { kind: ArtKind; id: string }) {
  const stroke = `url(#${id}-g)`;
  const common = {
    fill: "none",
    stroke,
    strokeWidth: 3,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (kind) {
    case "level":
      return (
        <g>
          <line x1="34" y1="76" x2="126" y2="76" {...common} />
          <circle cx="58" cy="50" r="14" {...common} />
          <circle cx="102" cy="50" r="14" {...common} />
        </g>
      );

    case "pressure":
      // A vertical form staying straight while arrows push in from both sides.
      return (
        <g>
          <rect x="70" y="30" width="20" height="60" rx="10" {...common} />
          <path d="M34 60h22M56 52l8 8-8 8" {...common} strokeWidth={2.5} />
          <path d="M126 60h-22M104 52l-8 8 8 8" {...common} strokeWidth={2.5} />
        </g>
      );

    case "split":
      return (
        <g>
          <path d="M80 22v76" {...common} strokeDasharray="6 8" strokeWidth={2.5} />
          <circle cx="50" cy="60" r="18" {...common} />
          <rect x="94" y="42" width="36" height="36" rx="9" {...common} />
        </g>
      );

    case "spiral":
      return (
        <path
          d="M80 60c0-8 7-14 15-14s15 7 15 16-9 20-21 20-25-11-25-26 13-28 30-28 34 15 34 34"
          {...common}
        />
      );

    case "shield":
      return (
        <g>
          <path d="M80 26l30 12v26c0 20-14 28-30 34-16-6-30-14-30-34V38z" {...common} />
          <path d="M67 62l9 9 18-19" {...common} strokeWidth={3.5} />
        </g>
      );

    case "bridge":
      return (
        <g>
          <path d="M28 78c18-30 86-30 104 0" {...common} />
          <line x1="28" y1="78" x2="132" y2="78" {...common} strokeWidth={2.5} />
          <line x1="56" y1="66" x2="56" y2="78" {...common} strokeWidth={2} />
          <line x1="80" y1="61" x2="80" y2="78" {...common} strokeWidth={2} />
          <line x1="104" y1="66" x2="104" y2="78" {...common} strokeWidth={2} />
        </g>
      );

    case "echo":
      return (
        <g>
          <circle cx="80" cy="60" r="8" fill={stroke} stroke="none" />
          <circle cx="80" cy="60" r="20" {...common} opacity={0.75} />
          <circle cx="80" cy="60" r="32" {...common} opacity={0.45} />
          <circle cx="80" cy="60" r="44" {...common} opacity={0.2} />
        </g>
      );

    case "quiet":
      return (
        <g>
          <line x1="40" y1="60" x2="62" y2="60" {...common} strokeWidth={2.5} />
          <line x1="98" y1="60" x2="120" y2="60" {...common} strokeWidth={2.5} />
          <circle cx="72" cy="60" r="3.5" fill={stroke} stroke="none" />
          <circle cx="80" cy="60" r="3.5" fill={stroke} stroke="none" />
          <circle cx="88" cy="60" r="3.5" fill={stroke} stroke="none" />
        </g>
      );
  }
}

/**
 * Progress ring. Used on units and on the dashboard.
 */
export function Ring({
  value,
  size = 44,
  stroke = 5,
  className,
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  className?: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));

  return (
    <span className={cx("relative inline-grid place-items-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="ring absolute inset-0">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-surface-2)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-brand-500)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (pct / 100) * c}
        />
      </svg>
      {children && <span className="relative">{children}</span>}
    </span>
  );
}
