"use client";

import { useTransition } from "react";

import { Button, Card } from "@/components/ui";
import type { PrepSheet } from "@/db";

import { generateSheet } from "./actions";

/**
 * §5.6 — the prep sheet. Printable, mobile-readable, and usable in a parked
 * car. The print styles matter: people do print this, and a sheet that prints
 * with a sidebar and a gradient on it is not a sheet.
 */
export function GeneratePrepSheet({
  situationId,
  existing,
}: {
  situationId: string;
  existing: PrepSheet | null;
}) {
  const [pending, startTransition] = useTransition();

  if (!existing) {
    return (
      <Card className="p-5">
        <p className="text-[14px] text-[var(--color-fg-muted)] leading-relaxed">
          One page: your three wants, the binary you are likely to accept, the one thing
          you will concede, the one you will not, and three lines in your own words.
        </p>
        <Button
          className="mt-4 w-full"
          disabled={pending}
          onClick={() => startTransition(() => void generateSheet(situationId))}
        >
          {pending ? "Writing it…" : "Generate my sheet"}
        </Button>
      </Card>
    );
  }

  return (
    <>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #prep-sheet, #prep-sheet * { visibility: visible; }
          #prep-sheet {
            position: absolute; left: 0; top: 0; width: 100%;
            border: none; box-shadow: none; padding: 0;
          }
          .no-print { display: none !important; }
        }
      `}</style>

      <Card id="prep-sheet" className="p-5">
        <div className="space-y-4">
          <Row label="What I want for me" value={existing.wantForMe} />
          <Row label="What I want for them" value={existing.wantForThem} />
          <Row label="What I want for this, long-term" value={existing.wantForRelationship} />

          <Divider />

          <Row label="The binary I will refuse" value={existing.falseBinary} />
          <Row label="The one thing I will concede" value={existing.theOneThingIWillConcede} />
          <Row
            label="The interpretation I will not concede"
            value={existing.theInterpretationIWillNotConcede}
          />

          <Divider />

          <Row
            label="What is probably underneath their hostility"
            value={existing.theirProbableUnderlyingPurpose}
            hint="For you. Never say this out loud."
          />

          <Divider />

          <div>
            <div className="text-[12.5px] font-semibold uppercase tracking-[0.1em] text-[var(--color-fg-subtle)] mb-2">
              Three lines I have rehearsed
            </div>
            <ol className="space-y-2.5">
              {existing.rehearsedLines.map((line, index) => (
                <li key={index} className="flex gap-2.5">
                  <span className="text-[12.5px] font-semibold text-[var(--color-brand-600)] mt-1 tabular-nums">
                    {index + 1}
                  </span>
                  <p className="reading text-[15px] leading-snug">&ldquo;{line}&rdquo;</p>
                </li>
              ))}
            </ol>
          </div>

          <Divider />

          <Row
            label="My escape hatch"
            value={existing.escapeHatch}
            hint="If it goes badly, this ends it with dignity."
          />

          <div className="pt-3 border-t-2 border-[var(--color-brand-500)]">
            <div className="text-[12.5px] font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-600)] mb-1.5">
              What I am actually here to do
            </div>
            <p className="reading text-[17px] leading-snug font-medium">
              {existing.whatIAmHereToDo}
            </p>
          </div>
        </div>
      </Card>

      <div className="mt-3 flex gap-2 no-print">
        <Button variant="secondary" size="sm" onClick={() => window.print()}>
          Print
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() => startTransition(() => void generateSheet(situationId))}
        >
          {pending ? "Rewriting…" : "Rewrite"}
        </Button>
      </div>
    </>
  );
}

function Row({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div>
      <div className="text-[12.5px] font-semibold uppercase tracking-[0.1em] text-[var(--color-fg-subtle)] mb-1">
        {label}
      </div>
      <p className="text-[14px] leading-relaxed">{value}</p>
      {hint && <p className="mt-0.5 text-[12.5px] text-[var(--color-fg-subtle)]">{hint}</p>}
    </div>
  );
}

function Divider() {
  return <div className="border-t border-[var(--color-border)]" />;
}
