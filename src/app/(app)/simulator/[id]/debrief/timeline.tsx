"use client";

import { useState } from "react";

import { cx } from "@/components/ui";
import { formatStamp, type FlaggedMoment, type SpeechEvent } from "@/lib/domain";

/**
 * §5.3.5 — the session as a horizontal band, colour-coded by safety state,
 * clickable to jump to that point in the transcript.
 *
 * The band is built from *turns*, not from a uniform time axis. A uniform axis
 * would render a two-minute silence as a wide empty stretch and a rapid,
 * escalating exchange as a sliver — which is backwards, because the sliver is
 * the part worth looking at. One segment per turn keeps the eye on the shape
 * of the conversation rather than on its clock.
 */
export function Timeline({
  events,
  turns,
  moments,
  personaName,
}: {
  events: SpeechEvent[];
  turns: Array<{ speaker: "user" | "persona"; text: string; startMs: number; endMs: number }>;
  moments: FlaggedMoment[];
  personaName: string;
}) {
  const [selected, setSelected] = useState<number | null>(null);

  if (!turns.length) {
    return <p className="text-[14px] text-[var(--color-fg-subtle)]">No timeline recorded.</p>;
  }

  const bargeIns = events.filter((e) => e.type === "barge-in");
  const duration = turns[turns.length - 1]?.endMs ?? 1;

  /** Nearest flagged moment to a turn, so a click can surface why it mattered. */
  const momentFor = (startMs: number, endMs: number) =>
    moments.find((m) => m.atMs >= startMs - 1500 && m.atMs <= endMs + 1500) ?? null;

  const active = selected !== null ? turns[selected] : null;
  const activeMoment = active ? momentFor(active.startMs, active.endMs) : null;

  return (
    <div>
      <div className="flex gap-[2px] h-11 rounded-[8px] overflow-hidden">
        {turns.map((turn, index) => {
          const moment = momentFor(turn.startMs, turn.endMs);
          const isUser = turn.speaker === "user";
          const flagged = moment?.valence;

          return (
            <button
              key={index}
              onClick={() => setSelected(selected === index ? null : index)}
              title={`${formatStamp(turn.startMs)} · ${isUser ? "You" : personaName}`}
              aria-label={`Turn at ${formatStamp(turn.startMs)}`}
              className={cx(
                "relative flex-1 min-w-[3px] transition-all duration-200 hover:opacity-100",
                selected === index ? "opacity-100 ring-2 ring-inset ring-[var(--color-fg)]" : "opacity-85",
              )}
              style={{
                background: flagged
                  ? flagged === "gain"
                    ? "var(--color-success)"
                    : "var(--color-signal)"
                  : isUser
                    ? "var(--color-brand-500)"
                    : "var(--color-border-strong)",
                // Longer turns get more width, within limits, so the band still
                // reads as a conversation rather than as an even grid.
                flexGrow: Math.max(1, Math.min(4, (turn.endMs - turn.startMs) / 3000)),
              }}
            />
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-between text-[12.5px] text-[var(--color-fg-subtle)]">
        <span>0:00</span>
        <div className="flex items-center gap-3.5">
          <Key colour="var(--color-brand-500)" label="You" />
          <Key colour="var(--color-border-strong)" label={personaName} />
          <Key colour="var(--color-signal)" label="Cost" />
          <Key colour="var(--color-success)" label="Gain" />
          {bargeIns.length > 0 && <span>{bargeIns.length} interruptions</span>}
        </div>
        <span>{formatStamp(duration)}</span>
      </div>

      {active && (
        <div className="mt-4 pt-4 border-t border-[var(--color-border)]">
          <div className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[var(--color-fg-subtle)]">
            {active.speaker === "user" ? "You" : personaName} · {formatStamp(active.startMs)}
          </div>
          <p
            className={cx(
              "mt-1.5",
              active.speaker === "persona"
                ? "reading text-[16px]"
                : "text-[14px] text-[var(--color-fg-muted)]",
            )}
          >
            {active.text}
          </p>
          {activeMoment && (
            <p className="mt-2.5 text-[14px] text-[var(--color-fg-muted)] border-l-2 border-[var(--color-brand-500)] pl-3">
              {activeMoment.whatItCost}
            </p>
          )}
        </div>
      )}

      {!active && (
        <p className="mt-3 text-[13px] text-[var(--color-fg-subtle)]">
          Click any segment to read that turn.
        </p>
      )}
    </div>
  );
}

function Key({ colour, label }: { colour: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="w-2.5 h-2.5 rounded-sm" style={{ background: colour }} />
      {label}
    </span>
  );
}
