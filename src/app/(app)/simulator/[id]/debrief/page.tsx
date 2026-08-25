import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Eye,
  Quote,
  RotateCcw,
  Sparkles,
  Target,
  X,
  Zap,
} from "lucide-react";

import { Artwork, Ring } from "@/components/artwork";
import { Button, cx } from "@/components/ui";
import { getDrill } from "@/content/drills";
import {
  DIMENSION_CRITERIA,
  DIMENSION_LABELS,
  INVERTED_DIMENSIONS,
  formatStamp,
  toTurns,
  type Dimension,
  type DimensionScore,
  type FlaggedMoment,
} from "@/lib/domain";
import { requireUser } from "@/lib/auth";
import { getSessionWithEverything } from "@/lib/store";

import { Timeline } from "./timeline";

export const metadata = { title: "Debrief" };
export const dynamic = "force-dynamic";

/**
 * The debrief.
 *
 * §10 says: build for the moment someone is told something true about their
 * own behaviour that they had not noticed. That is this screen, and the
 * previous version buried it — stacked sections of prose and meters, with the
 * reveal appearing four scrolls down under a heading like any other.
 *
 * It is staged now. The score lands first. Then the two or three moments that
 * decided it, one card each. Then, as its own beat, what the counterpart was
 * actually protecting. The full rubric is still here and still auditable, but
 * it is folded away, because nobody's first question is "how did I score on
 * tentative language".
 */
export default async function DebriefPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const found = await getSessionWithEverything(id, user.id);
  if (!found || !found.persona) notFound();

  const { session, persona, evaluation } = found;
  const config = persona.configJson;
  const chunks = session.transcriptJson?.chunks ?? [];
  const turns = toTurns(chunks);

  /* §9.4 — a session stood down for safety is never scored. */
  if (session.status === "ended_by_safety") {
    return (
      <div className="max-w-lg mx-auto text-center py-16">
        <h1 className="display-3">We stopped this one early.</h1>
        <p className="mt-4 text-[15.5px] text-[var(--color-fg-muted)] leading-relaxed">
          This session was ended because of something you said, and it has not been
          scored. There is no reading of your performance here and there should not be.
          Your transcript is saved, private, and deletable any time.
        </p>
        <Link href="/dashboard" className="inline-block mt-7">
          <Button variant="secondary">Back to dashboard</Button>
        </Link>
      </div>
    );
  }

  if (!evaluation) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="text-center py-12">
          <h1 className="display-3">Too short to score.</h1>
          <p className="mt-3 text-[15.5px] text-[var(--color-fg-muted)]">
            A session needs a few exchanges before a reading of it means anything.
          </p>
          <Link href="/simulator" className="inline-block mt-6">
            <Button>Run it again</Button>
          </Link>
        </div>
        <Transcript turns={turns} name={config.name} />
      </div>
    );
  }

  const scores = evaluation.rubricScoresJson as DimensionScore[];
  const moments = evaluation.flaggedMomentsJson as FlaggedMoment[];
  const metrics = evaluation.innerGameMetricsJson;
  const prescription = evaluation.prescriptionJson;
  const score = Math.round(evaluation.overallScore);

  const best = moments.find((m) => m.valence === "gain") ?? null;
  const costs = moments.filter((m) => m.valence === "cost").slice(0, 2);
  const ordered = [best, ...costs].filter(Boolean) as FlaggedMoment[];
  const drill = getDrill(prescription.drill) ?? getDrill("task-sorter");

  return (
    <div className="max-w-3xl mx-auto">
      {/* ── The score lands ─────────────────────────────────────────────── */}
      <div className="card card-lit overflow-hidden mb-8 rise">
        <div className="relative h-[120px] bg-[var(--color-surface)]">
          <Artwork kind={score >= 70 ? "level" : "pressure"} seed={score} />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-elevated)] via-[var(--color-elevated)]/40 to-transparent" />
        </div>

        <div className="px-7 pb-7 -mt-10 relative text-center">
          <Ring value={score} size={104} stroke={9} className="mx-auto">
            <span className="text-[34px] font-bold tabular-nums tracking-[-0.03em] leading-none">
              {score}
            </span>
          </Ring>

          <h1 className="display-3 mt-5 max-w-xl mx-auto leading-tight">
            {evaluation.headline}
          </h1>

          <p className="mt-3 text-[14px] text-[var(--color-fg-subtle)]">
            {config.name} · hostility {session.hostilityAtRun ?? config.hostility}/5 ·{" "}
            {session.difficulty}
          </p>

          <div className="mt-5 flex flex-wrap gap-2 justify-center">
            <Verdict ok={evaluation.metWinCondition} label="Win condition" />
            <Verdict ok={evaluation.reachedUnderlyingPurpose} label="Reached them" />
            {metrics.detachmentAsContemptFlag && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--color-signal-bg)] text-[var(--color-signal)] text-[13px] font-semibold">
                <X className="w-3.5 h-3.5" strokeWidth={3} />
                Warmth dropped
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── The moments ─────────────────────────────────────────────────── */}
      {ordered.length > 0 && (
        <section className="mb-8">
          <h2 className="eyebrow mb-4">The moments that decided it</h2>
          <div className="space-y-4">
            {ordered.map((m, i) => (
              <Moment key={i} moment={m} />
            ))}
          </div>
        </section>
      )}

      {/* ── The reveal, as its own beat ─────────────────────────────────── */}
      <section className="mb-8">
        <div className="card card-lit overflow-hidden">
          <div className="px-7 py-6">
            <div className="flex items-center gap-2.5 mb-4">
              <span className="grid place-items-center w-9 h-9 rounded-xl grad-brand">
                <Eye className="w-[18px] h-[18px] text-white" strokeWidth={2.25} />
              </span>
              <span className="eyebrow">What {config.name} was protecting</span>
            </div>

            <p className="reading text-[19px]">{config.underlyingPurpose}</p>

            <p className="mt-5 text-[13.5px] text-[var(--color-fg-subtle)] leading-relaxed">
              Withheld until now on purpose. {config.name} never says it and never would.
              The hostility was protecting something — that is almost always true, and
              noticing it in the room is the difference between winning an argument and
              getting somewhere.
            </p>

            {config.disarmers.length > 0 && (
              <div className="mt-5 pt-5 border-t border-[var(--color-border)]">
                <p className="eyebrow mb-2.5">What would have reached them</p>
                <ul className="space-y-2">
                  {config.disarmers.map((d) => (
                    <li key={d} className="flex gap-2.5 text-[14.5px] text-[var(--color-fg-muted)]">
                      <Target className="w-4 h-4 mt-1 text-[var(--color-brand-600)] shrink-0" strokeWidth={2.25} />
                      {d}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── Voice ───────────────────────────────────────────────────────── */}
      <section className="mb-8">
        <h2 className="eyebrow mb-4">What your voice was doing</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          <VoiceStat
            label="Approval-seeking"
            value={metrics.approvalSeekingIndex}
            invert
            hint="Hedges and permission-asking, heard not counted"
          />
          <VoiceStat label="Warmth" value={metrics.warmthScore} hint="The check against going cold" />
          <div className="card p-5">
            <div className="eyebrow mb-2">Posture</div>
            <p className="text-[19px] font-semibold tracking-[-0.02em] capitalize leading-tight">
              {metrics.verticalityDirection.replace(/-/g, " ")}
            </p>
            <p className="mt-1.5 text-[13.5px] text-[var(--color-fg-subtle)]">
              {metrics.taskConfusionEvents} task-confusion{" "}
              {metrics.taskConfusionEvents === 1 ? "moment" : "moments"}
            </p>
          </div>
        </div>
      </section>

      {/* ── Timeline ────────────────────────────────────────────────────── */}
      <section className="mb-8">
        <h2 className="eyebrow mb-4">How safety moved</h2>
        <div className="card p-5">
          <Timeline
            events={session.transcriptJson?.events ?? []}
            turns={turns}
            moments={moments}
            personaName={config.name}
          />
        </div>
      </section>

      {/* ── Next ────────────────────────────────────────────────────────── */}
      <section className="mb-8">
        <h2 className="eyebrow mb-4">Next</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          {drill && (
            <Next href={`/drills/${drill.id}`} icon={Zap} kicker="Drill" title={drill.title} />
          )}
          <Next href="/library" icon={BookOpen} kicker="Read" title={prescription.essay} />
          <Next
            href="/simulator"
            icon={RotateCcw}
            kicker="Run again"
            title={prescription.rerunWithChange}
          />
        </div>
      </section>

      {/* ── Full rubric, folded ─────────────────────────────────────────── */}
      <details className="card overflow-hidden group mb-8">
        <summary className="px-5 py-4 cursor-pointer list-none flex items-center justify-between">
          <span className="eyebrow">All 16 scores</span>
          <ChevronDown className="w-4 h-4 text-[var(--color-fg-subtle)] group-open:rotate-180 transition-transform" strokeWidth={2.5} />
        </summary>
        <div className="px-5 pb-5 grid sm:grid-cols-2 gap-x-8 gap-y-4 border-t border-[var(--color-border)] pt-4">
          {scores.map((s) => (
            <ScoreRow key={s.dimension} score={s} />
          ))}
        </div>
      </details>

      <details className="card overflow-hidden group">
        <summary className="px-5 py-4 cursor-pointer list-none flex items-center justify-between">
          <span className="eyebrow">Full transcript</span>
          <ChevronDown className="w-4 h-4 text-[var(--color-fg-subtle)] group-open:rotate-180 transition-transform" strokeWidth={2.5} />
        </summary>
        <div className="px-6 pb-6 border-t border-[var(--color-border)] pt-5">
          <Transcript turns={turns} name={config.name} />
        </div>
      </details>
    </div>
  );
}

/* ── pieces ───────────────────────────────────────────────────────────── */

function Verdict({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-semibold",
        ok
          ? "bg-[var(--color-success-bg)] text-[var(--color-success)]"
          : "bg-[var(--color-surface-2)] text-[var(--color-fg-subtle)]",
      )}
    >
      {ok ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : <X className="w-3.5 h-3.5" strokeWidth={3} />}
      {label}
    </span>
  );
}

function Moment({ moment }: { moment: FlaggedMoment }) {
  const gain = moment.valence === "gain";
  return (
    <div className="card overflow-hidden">
      <div
        className={cx(
          "px-5 py-2.5 flex items-center gap-2.5",
          gain ? "bg-[var(--color-success-bg)]" : "bg-[var(--color-signal-bg)]",
        )}
      >
        <span
          className={cx(
            "grid place-items-center w-6 h-6 rounded-full text-white shrink-0",
            gain ? "bg-[var(--color-success)]" : "bg-[var(--color-signal)]",
          )}
        >
          {gain ? <Check className="w-3.5 h-3.5" strokeWidth={3.25} /> : <X className="w-3.5 h-3.5" strokeWidth={3.25} />}
        </span>
        <span
          className={cx(
            "text-[13.5px] font-bold",
            gain ? "text-[var(--color-success)]" : "text-[var(--color-signal)]",
          )}
        >
          {gain ? "This worked" : "This cost you"}
        </span>
        <span className="text-[13px] text-[var(--color-fg-subtle)] tabular-nums ml-auto">
          {formatStamp(moment.atMs)} · {DIMENSION_LABELS[moment.dimension]}
        </span>
      </div>

      <div className="p-5">
        <div className="flex gap-3">
          <Quote className="w-5 h-5 text-[var(--color-border-strong)] shrink-0 mt-1" strokeWidth={2} />
          <p className="reading text-[18px]">{moment.quote}</p>
        </div>

        <p className="mt-4 text-[14.5px] text-[var(--color-fg-muted)] leading-relaxed">
          {moment.whatItCost}
        </p>

        {!gain && (
          <div className="mt-4 pt-4 border-t border-[var(--color-border)]">
            <div className="flex items-center gap-2 mb-2.5">
              <Sparkles className="w-4 h-4 text-[var(--color-brand-600)]" strokeWidth={2.25} />
              <span className="eyebrow">A line that was available to you</span>
            </div>
            <p className="reading text-[18px]">{moment.rewrite}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function VoiceStat({
  label,
  value,
  hint,
  invert,
}: {
  label: string;
  value: number;
  hint: string;
  invert?: boolean;
}) {
  const good = invert ? value < 45 : value > 55;
  return (
    <div className="card p-5">
      <div className="eyebrow mb-2">{label}</div>
      <div className="flex items-baseline gap-2">
        <span className="text-[30px] font-bold tabular-nums tracking-[-0.03em] leading-none">
          {Math.round(value)}
        </span>
        <span
          className={cx(
            "text-[13px] font-semibold",
            good ? "text-[var(--color-success)]" : "text-[var(--color-signal)]",
          )}
        >
          {invert ? (good ? "low" : "high") : good ? "held" : "low"}
        </span>
      </div>
      <div className="mt-3 h-2 rounded-full bg-[var(--color-surface-2)] overflow-hidden">
        <div
          className={cx("h-full rounded-full", good ? "bg-[var(--color-success)]" : "bg-[var(--color-signal)]")}
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
      <p className="mt-2.5 text-[13px] text-[var(--color-fg-subtle)] leading-snug">{hint}</p>
    </div>
  );
}

function Next({
  href,
  icon: Icon,
  kicker,
  title,
}: {
  href: string;
  icon: typeof Zap;
  kicker: string;
  title: string;
}) {
  return (
    <Link href={href} className="card card-hover p-5 flex flex-col group">
      <span className="grid place-items-center w-9 h-9 rounded-xl bg-[var(--color-brand-50)] mb-3">
        <Icon className="w-[18px] h-[18px] text-[var(--color-brand-600)]" strokeWidth={2.25} />
      </span>
      <span className="eyebrow mb-1.5">{kicker}</span>
      <span className="text-[15px] font-semibold leading-snug flex-1">{title}</span>
      <ArrowRight
        className="w-4 h-4 mt-3 text-[var(--color-brand-600)] group-hover:translate-x-1 transition-transform"
        strokeWidth={2.5}
      />
    </Link>
  );
}

function ScoreRow({ score }: { score: DimensionScore }) {
  const inverted = INVERTED_DIMENSIONS.has(score.dimension);

  if (!score.opportunityPresent) {
    return (
      <div className="opacity-45">
        <div className="flex justify-between text-[14px]">
          <span className="font-medium">{DIMENSION_LABELS[score.dimension]}</span>
          <span className="text-[13px] text-[var(--color-fg-subtle)]">no opportunity</span>
        </div>
      </div>
    );
  }

  return (
    <details>
      <summary className="cursor-pointer list-none">
        <div className="flex justify-between items-baseline mb-1.5">
          <span className="text-[14px] font-medium">{DIMENSION_LABELS[score.dimension]}</span>
          <span className="text-[15px] font-bold tabular-nums">{Math.round(score.score)}</span>
        </div>
        <div className="h-1.5 rounded-full bg-[var(--color-surface-2)] overflow-hidden">
          <div
            className={cx("h-full rounded-full", inverted ? "bg-[var(--color-signal)]" : "grad-brand")}
            style={{ width: `${score.score}%` }}
          />
        </div>
      </summary>
      <p className="mt-2 text-[13.5px] text-[var(--color-fg-muted)] leading-relaxed">
        {score.rationale}
      </p>
      <p className="mt-1.5 text-[13px] text-[var(--color-fg-subtle)] leading-relaxed">
        {DIMENSION_CRITERIA[score.dimension as Dimension]}
      </p>
    </details>
  );
}

function Transcript({
  turns,
  name,
}: {
  turns: Array<{ speaker: "user" | "persona"; text: string; startMs: number }>;
  name: string;
}) {
  if (!turns.length) {
    return <p className="text-[14px] text-[var(--color-fg-subtle)]">No transcript recorded.</p>;
  }
  return (
    <ol className="space-y-5">
      {turns.map((t, i) => (
        <li key={i} className="flex gap-4">
          <span className="w-14 shrink-0 text-[12.5px] text-[var(--color-fg-subtle)] tabular-nums pt-1">
            {formatStamp(t.startMs)}
          </span>
          <div className="min-w-0 flex-1">
            <div
              className={cx(
                "eyebrow mb-1",
                t.speaker === "user" && "text-[var(--color-brand-600)]",
              )}
            >
              {t.speaker === "user" ? "You" : name}
            </div>
            <p
              className={cx(
                t.speaker === "persona"
                  ? "reading text-[16.5px]"
                  : "text-[15px] text-[var(--color-fg-muted)] leading-relaxed",
              )}
            >
              {t.text}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
