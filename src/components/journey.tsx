"use client";

import Link from "next/link";
import { Check, Lock, Play, Star } from "lucide-react";

import { Artwork, type ArtKind } from "./artwork";
import { cx } from "./ui";

/**
 * The path.
 *
 * A list tells you what exists. A path tells you where you are, what you have
 * done, and what is next — which is the question someone actually opens a
 * learning product to answer.
 *
 * Nodes alternate left and right down a spine so the eye travels rather than
 * scans, and the current node is the visual centre of gravity. The whole
 * structure is deliberately physical: nodes have weight and depth, they sink
 * when pressed, and the one you are on has a halo.
 *
 * The pattern is Duolingo's and it works because progress is *spatial*. You
 * remember where you got to.
 */

export type Stop = {
  slug: string;
  title: string;
  href: string;
  minutes: number;
  art: ArtKind;
  state: "done" | "current" | "locked";
  /** Shown on the card beside the node. */
  detail?: string;
};

export function Journey({ stops, unit }: { stops: Stop[]; unit: string }) {
  return (
    <div className="relative">
      {/* The spine. Sits behind the nodes and stops short at both ends. */}
      <div
        className="absolute left-1/2 -translate-x-1/2 top-8 bottom-8 w-[3px] rounded-full bg-[var(--color-surface-2)]"
        aria-hidden
      />

      <ol className="relative space-y-3">
        {stops.map((stop, i) => {
          // Alternate sides, with a gentle lateral drift so the path curves
          // rather than zig-zagging mechanically.
          const left = i % 2 === 0;
          const drift = [0, 14, 22, 14][i % 4] ?? 0;

          return (
            <li
              key={stop.slug}
              className={cx("relative flex items-center gap-4", left ? "flex-row" : "flex-row-reverse")}
              style={{ marginLeft: left ? -drift : drift, marginRight: left ? drift : -drift }}
            >
              {/* Card on the outside */}
              <div className="flex-1 min-w-0">
                <StopCard stop={stop} align={left ? "right" : "left"} />
              </div>

              {/* Node on the spine */}
              <Link
                href={stop.state === "locked" ? "#" : stop.href}
                aria-disabled={stop.state === "locked"}
                tabIndex={stop.state === "locked" ? -1 : undefined}
                className={cx(
                  "node shrink-0 w-[62px] h-[62px] z-10",
                  stop.state === "done" && "node-done",
                  stop.state === "current" && "node-current",
                  stop.state === "locked" && "node-locked pointer-events-none",
                )}
                title={stop.title}
              >
                {stop.state === "done" ? (
                  <Check className="w-6 h-6" strokeWidth={3.25} />
                ) : stop.state === "current" ? (
                  <Play className="w-6 h-6 ml-0.5" strokeWidth={2.75} fill="currentColor" />
                ) : (
                  <Lock className="w-5 h-5" strokeWidth={2.5} />
                )}
              </Link>

              {/* Spacer opposite the card keeps the spine centred */}
              <div className="flex-1 min-w-0 hidden sm:block" />
            </li>
          );
        })}
      </ol>

      <div className="relative mt-6 flex justify-center">
        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--color-surface-2)] text-[13.5px] font-medium text-[var(--color-fg-subtle)]">
          <Star className="w-4 h-4" strokeWidth={2.25} />
          End of {unit}
        </span>
      </div>
    </div>
  );
}

function StopCard({ stop, align }: { stop: Stop; align: "left" | "right" }) {
  const locked = stop.state === "locked";

  const body = (
    <div
      className={cx(
        "card card-hover overflow-hidden flex",
        align === "right" ? "flex-row" : "flex-row-reverse",
        locked && "opacity-50 pointer-events-none",
      )}
    >
      <div className="w-[86px] shrink-0 bg-[var(--color-surface)] self-stretch">
        <Artwork kind={stop.art} seed={stop.slug.length} />
      </div>
      <div className={cx("flex-1 min-w-0 px-4 py-3.5", align === "left" && "text-right")}>
        <p className="text-[15.5px] font-semibold tracking-[-0.015em] leading-snug line-clamp-2">
          {stop.title}
        </p>
        <p className="mt-1 text-[13.5px] text-[var(--color-fg-subtle)]">
          {stop.detail ?? `${stop.minutes} min`}
        </p>
      </div>
    </div>
  );

  return locked ? body : <Link href={stop.href}>{body}</Link>;
}
