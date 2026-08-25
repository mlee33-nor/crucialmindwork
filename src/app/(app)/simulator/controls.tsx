"use client";

import { useState } from "react";

import { cx } from "@/components/ui";

/**
 * §5.3.2 — three difficulty modes.
 *
 * Assisted is the default and is not framed as easy mode. This is a gym: the
 * whisper and the rewind are the spotter, and starting under a bar you cannot
 * lift teaches nothing except that you cannot lift it.
 */
const MODES = [
  {
    value: "assisted",
    label: "Assisted",
    detail: "Coach whisper between turns, and you can take a line again.",
  },
  {
    value: "live",
    label: "Live",
    detail: "Whisper only. No second attempts.",
  },
  {
    value: "unassisted",
    label: "Unassisted",
    detail: "Nothing. Graded properly.",
  },
] as const;

export function DifficultyPicker({ compact }: { compact?: boolean }) {
  const [value, setValue] = useState<string>("assisted");
  const active = MODES.find((m) => m.value === value);

  return (
    <div className={compact ? "" : "min-w-[280px]"}>
      <input type="hidden" name="difficulty" value={value} />
      <div className="text-[13px] font-semibold uppercase tracking-[0.1em] text-[var(--color-fg-subtle)] mb-1.5">
        Difficulty
      </div>
      <div className="inline-flex p-0.5 rounded-[10px] bg-[var(--color-surface-2)] border border-[var(--color-border)]">
        {MODES.map((mode) => (
          <button
            key={mode.value}
            type="button"
            onClick={() => setValue(mode.value)}
            className={cx(
              "px-3 py-1.5 rounded-[8px] text-[13.5px] font-medium transition-all duration-150",
              value === mode.value
                ? "bg-[var(--color-elevated)] text-[var(--color-fg)] shadow-[var(--shadow-xs)]"
                : "text-[var(--color-fg-subtle)] hover:text-[var(--color-fg-muted)]",
            )}
          >
            {mode.label}
          </button>
        ))}
      </div>
      {!compact && active && (
        <p className="mt-1.5 text-[13px] text-[var(--color-fg-subtle)]">{active.detail}</p>
      )}
    </div>
  );
}

export function HostilityDial({ defaultValue }: { defaultValue: number }) {
  const [value, setValue] = useState(defaultValue);
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[13px] font-semibold uppercase tracking-[0.1em] text-[var(--color-fg-subtle)]">
          Hostility
        </span>
        <span className="text-[13.5px] font-semibold tabular-nums">{value}/5</span>
      </div>
      <input type="hidden" name="hostility" value={value} />
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((level) => (
          <button
            key={level}
            type="button"
            aria-label={`Hostility ${level}`}
            onClick={() => setValue(level)}
            className={cx(
              "h-1.5 flex-1 rounded-full transition-colors duration-200",
              level <= value ? "grad-brand" : "bg-[var(--color-surface-2)]",
            )}
          />
        ))}
      </div>
    </div>
  );
}
