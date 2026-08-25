"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Check, RotateCcw, Shuffle, X } from "lucide-react";

import { Button, cx, inputClass } from "@/components/ui";
import type { Drill } from "@/content/drills";

import { recordSortAttempt, submitDrill, type DrillFeedbackResult } from "../actions";

/**
 * The practice loop.
 *
 * Prompt, answer, verdict — with the verdict arriving as a bar across the
 * bottom of the screen rather than as a paragraph further down the page. That
 * placement is the whole trick: feedback under the thumb, with the next action
 * already inside it, is read; feedback below the fold is skimmed.
 */
export function DrillRunner({ drill }: { drill: Drill }) {
  return drill.kind === "sort" ? <SortDrill drill={drill} /> : <WriteDrill drill={drill} />;
}

/* ── Task Sorter ──────────────────────────────────────────────────────── */

function SortDrill({ drill }: { drill: Drill }) {
  const cards = drill.cards ?? [];
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Array<"mine" | "theirs">>([]);
  const [picked, setPicked] = useState<"mine" | "theirs" | null>(null);
  const [, start] = useTransition();

  const card = cards[index];
  const done = index >= cards.length;
  const correct = answers.filter((a, i) => a === cards[i]?.answer).length;
  const right = picked !== null && picked === card?.answer;

  const choose = (choice: "mine" | "theirs") => {
    if (picked) return;
    setPicked(choice);
    setAnswers((p) => [...p, choice]);
  };

  const next = () => {
    setPicked(null);
    const n = index + 1;
    setIndex(n);
    if (n >= cards.length) {
      const detail = cards.map((c, i) => `${c.text} -> ${answers[i] ?? "—"} (${c.answer})`).join("\n");
      start(() => recordSortAttempt({ correct, total: cards.length, detail }));
    }
  };

  if (done) {
    return <Result score={correct} total={cards.length} onAgain={() => { setIndex(0); setAnswers([]); setPicked(null); }} />;
  }
  if (!card) return null;

  return (
    <>
      <Progress current={index} total={cards.length} />

      <div className="card p-8 sm:p-12 text-center min-h-[220px] grid place-items-center">
        <p className="reading text-[25px] leading-snug mx-auto">{card.text}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 mt-6">
        <button
          onClick={() => choose("mine")}
          disabled={Boolean(picked)}
          className={cx(
            "press h-16 text-[17px]",
            picked === null
              ? "press-secondary"
              : card.answer === "mine"
                ? "press-success"
                : picked === "mine"
                  ? "press-danger"
                  : "press-secondary opacity-40",
          )}
        >
          Mine
        </button>
        <button
          onClick={() => choose("theirs")}
          disabled={Boolean(picked)}
          className={cx(
            "press h-16 text-[17px]",
            picked === null
              ? "press-secondary"
              : card.answer === "theirs"
                ? "press-success"
                : picked === "theirs"
                  ? "press-danger"
                  : "press-secondary opacity-40",
          )}
        >
          Theirs
        </button>
      </div>

      {picked && (
        <FeedbackBar tone={right ? "good" : "poor"}>
          <div className="flex items-start gap-3.5 flex-1 min-w-0">
            <span
              className={cx(
                "grid place-items-center w-11 h-11 rounded-full shrink-0 text-white",
                right ? "bg-[var(--color-success)]" : "bg-[var(--color-signal)]",
              )}
            >
              {right ? <Check className="w-6 h-6" strokeWidth={3} /> : <X className="w-6 h-6" strokeWidth={3} />}
            </span>
            <div className="min-w-0">
              <p
                className={cx(
                  "text-[17px] font-bold tracking-[-0.02em]",
                  right ? "text-[var(--color-success)]" : "text-[var(--color-signal)]",
                )}
              >
                {right ? "Correct" : `Actually: ${card.answer}`}
              </p>
              <p className="mt-1 text-[14.5px] text-[var(--color-fg-muted)] leading-relaxed max-w-2xl">
                {card.rationale}
              </p>
            </div>
          </div>
          <Button onClick={next} className={cx("shrink-0 w-full sm:w-auto", right && "press-success")}>
            {index + 1 >= cards.length ? "See result" : "Continue"}
          </Button>
        </FeedbackBar>
      )}
    </>
  );
}

/* ── Written drills ───────────────────────────────────────────────────── */

function WriteDrill({ drill }: { drill: Drill }) {
  const [promptIndex, setPromptIndex] = useState(() =>
    Math.floor(Math.random() * Math.max(1, drill.prompts.length)),
  );
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<DrillFeedbackResult | null>(null);
  const [pending, start] = useTransition();

  const prompt = useMemo(
    () => drill.prompts[promptIndex % Math.max(1, drill.prompts.length)] ?? "",
    [drill.prompts, promptIndex],
  );

  const submit = () =>
    start(async () => setResult(await submitDrill({ drillId: drill.id, prompt, answer })));

  const again = () => {
    setResult(null);
    setAnswer("");
    setPromptIndex((i) => i + 1);
  };

  const scored = result?.ok ? result : null;
  const tone = scored ? (scored.score >= 75 ? "good" : scored.score >= 45 ? "mixed" : "poor") : "good";

  return (
    <>
      <div className="card overflow-hidden">
        <div className="px-6 pt-5 pb-2">
          <div className="eyebrow">
            {drill.id === "story-auditor" ? "Your turn" : "They say"}
          </div>
        </div>
        <div className="px-6 pb-6">
          <p className="reading text-[21px] leading-snug">{prompt}</p>
        </div>
      </div>

      <div className="mt-5">
        <p className="text-[14.5px] text-[var(--color-fg-muted)] leading-relaxed mb-3">
          {drill.instruction}
        </p>
        <textarea
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          rows={drill.id === "story-auditor" ? 9 : 5}
          disabled={pending || Boolean(scored)}
          autoFocus
          placeholder="Write it the way you would say it out loud…"
          className={cx(inputClass, "resize-none leading-relaxed text-[16px]")}
        />
      </div>

      {!scored && (
        <div className="mt-5 flex items-center gap-3">
          <Button
            onClick={submit}
            disabled={pending || answer.trim().length < 5}
            className="flex-1 sm:flex-none sm:min-w-[180px]"
          >
            {pending ? "Checking…" : "Check"}
          </Button>
          <Button variant="ghost" onClick={again} disabled={pending}>
            <Shuffle className="w-4 h-4" strokeWidth={2.25} />
            Another prompt
          </Button>
        </div>
      )}

      {result && !result.ok && (
        <p className="mt-4 text-[14.5px] text-[var(--color-danger)]">{result.message}</p>
      )}

      {scored && (
        <FeedbackBar tone={tone}>
          <div className="flex items-start gap-3.5 flex-1 min-w-0">
            <span
              className={cx(
                "grid place-items-center w-14 h-14 rounded-full shrink-0 text-white text-[19px] font-bold tabular-nums",
                tone === "good"
                  ? "bg-[var(--color-success)]"
                  : tone === "mixed"
                    ? "bg-[var(--color-warning)]"
                    : "bg-[var(--color-signal)]",
              )}
            >
              {Math.round(scored.score)}
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-[16px] font-semibold leading-snug">{scored.verdict}</p>

              {(scored.whatWorked.length > 0 || scored.whatMissed.length > 0) && (
                <div className="mt-2.5 flex flex-wrap gap-x-6 gap-y-1.5">
                  {scored.whatWorked.slice(0, 2).map((w, i) => (
                    <span key={`w${i}`} className="inline-flex items-start gap-1.5 text-[14px] text-[var(--color-fg-muted)]">
                      <Check className="w-4 h-4 mt-0.5 text-[var(--color-success)] shrink-0" strokeWidth={2.75} />
                      {w}
                    </span>
                  ))}
                  {scored.whatMissed.slice(0, 2).map((w, i) => (
                    <span key={`m${i}`} className="inline-flex items-start gap-1.5 text-[14px] text-[var(--color-fg-muted)]">
                      <X className="w-4 h-4 mt-0.5 text-[var(--color-signal)] shrink-0" strokeWidth={2.75} />
                      {w}
                    </span>
                  ))}
                </div>
              )}

              {scored.modelAnswer && (
                <details className="mt-3 group">
                  <summary className="cursor-pointer text-[14px] font-medium text-[var(--color-brand-600)] list-none">
                    Show a strong version
                  </summary>
                  <p className="reading text-[17px] mt-2.5">{scored.modelAnswer}</p>
                </details>
              )}
            </div>
          </div>

          <div className="flex gap-2.5 shrink-0 w-full sm:w-auto">
            <Button onClick={again} className={cx("flex-1", tone === "good" && "press-success")}>
              <RotateCcw className="w-4 h-4" strokeWidth={2.5} />
              Another rep
            </Button>
            <Link href="/drills" className="shrink-0">
              <Button variant="secondary">Done</Button>
            </Link>
          </div>
        </FeedbackBar>
      )}
    </>
  );
}

/* ── shared ───────────────────────────────────────────────────────────── */

function Progress({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-3.5 mb-6">
      <div className="seg flex-1">
        <span style={{ width: `${(current / total) * 100}%` }} />
      </div>
      <span className="text-[14px] font-semibold tabular-nums text-[var(--color-fg-subtle)] shrink-0">
        {current + 1}/{total}
      </span>
    </div>
  );
}

function FeedbackBar({
  tone,
  children,
}: {
  tone: "good" | "mixed" | "poor";
  children: React.ReactNode;
}) {
  return (
    <>
      {/* Keeps the last of the content clear of the fixed bar. */}
      <div className="h-56" aria-hidden />
      <div
        className={cx(
          "feedback-bar fixed bottom-0 left-0 right-0 z-40 lg:pl-[264px]",
          tone === "good" ? "feedback-good" : tone === "mixed" ? "feedback-mixed" : "feedback-poor",
        )}
      >
        <div className="mx-auto max-w-3xl px-6 sm:px-10 py-5 flex flex-col sm:flex-row sm:items-center gap-4">
          {children}
        </div>
      </div>
    </>
  );
}

function Result({
  score,
  total,
  onAgain,
}: {
  score: number;
  total: number;
  onAgain: () => void;
}) {
  const pct = Math.round((score / total) * 100);
  const good = pct >= 70;

  return (
    <div className="card card-lit p-10 text-center">
      <span
        className={cx(
          "inline-grid place-items-center w-20 h-20 rounded-full mb-6 text-white shadow-[var(--shadow-md)]",
          good ? "bg-[var(--color-success)]" : "bg-[var(--color-brand-500)]",
        )}
      >
        <Check className="w-10 h-10" strokeWidth={3} />
      </span>

      <div className="text-[52px] font-bold tabular-nums leading-none tracking-[-0.04em]">
        {score}
        <span className="text-[var(--color-fg-subtle)] text-[30px]">/{total}</span>
      </div>

      <p className="mt-4 text-[15.5px] text-[var(--color-fg-muted)] max-w-md mx-auto leading-relaxed">
        The ones people miss are almost always the ones where caring about something and
        controlling it feel like the same thing.
      </p>

      <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
        <Button onClick={onAgain} className="sm:min-w-[160px]">
          <RotateCcw className="w-4 h-4" strokeWidth={2.5} />
          Go again
        </Button>
        <Link href="/drills">
          <Button variant="secondary" className="w-full sm:w-auto">
            Back to drills
          </Button>
        </Link>
      </div>
    </div>
  );
}
