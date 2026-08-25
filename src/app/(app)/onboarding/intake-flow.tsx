"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Badge, Button, ButtonLink, Card, cx, inputClass } from "@/components/ui";
import {
  TACTIC_LABELS,
  USER_PATTERN_LABELS,
  tacticSchema,
  userPatternSchema,
  type Tactic,
  type UserPattern,
} from "@/lib/domain";

import { acknowledgeSafety, submitIntake, type IntakeResult } from "./actions";

const TACTICS = tacticSchema.options;
const PATTERNS = userPatternSchema.options;

type Step = 0 | 1 | 2 | 3 | 4;

export function IntakeFlow() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(0);
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<IntakeResult | null>(null);

  const [dreaded, setDreaded] = useState("");
  const [relationship, setRelationship] = useState("");
  const [theirTactics, setTheirTactics] = useState<Tactic[]>([]);
  const [myPatterns, setMyPatterns] = useState<UserPattern[]>([]);
  const [whatIWant, setWhatIWant] = useState("");
  const [date, setDate] = useState("");

  const submit = () => {
    startTransition(async () => {
      const outcome = await submitIntake({
        dreadedConversation: dreaded,
        relationship: relationship || "Not specified",
        theirTactics,
        myPatterns,
        whatIWant,
        conversationDate: date || null,
      });
      if (outcome.status === "ready") {
        // §5.1 — onboarding ends inside a simulation, not on a dashboard.
        router.push(`/simulator/${outcome.sessionId}`);
        return;
      }
      setResult(outcome);
    });
  };

  if (result?.status === "blocked") {
    return <Blocked result={result} />;
  }

  if (pending) {
    return (
      <div className="min-h-[60vh] grid place-items-center">
        <div className="text-center max-w-sm">
          <div className="w-14 h-14 rounded-full grad-brand mx-auto breathe" />
          <p className="mt-5 text-[15px] font-medium">Building the person you described.</p>
          <p className="mt-1.5 text-[14.5px] text-[var(--color-fg-muted)] leading-relaxed">
            Their version of events, what sets them off, what actually reaches them —
            and the thing underneath it that they would never say out loud.
          </p>
        </div>
      </div>
    );
  }

  const canAdvance =
    step === 0 ? dreaded.trim().length > 30 : step === 1 ? relationship.trim().length > 0 : true;

  return (
    <div className="max-w-2xl mx-auto">
      <Progress step={step} />

      {result?.status === "failed" && (
        <div className="mb-5 rounded-[var(--radius-card)] bg-[var(--color-danger-bg)] px-4 py-3 text-[14.5px]">
          {result.message}
        </div>
      )}

      {step === 0 && (
        <div className="rise">
          <h1 className="text-[30px] font-semibold tracking-[-0.025em] leading-tight">
            What conversation are you dreading?
          </h1>
          <p className="mt-2.5 text-[15px] text-[var(--color-fg-muted)] leading-relaxed">
            Who is it with, what happened, and what are you afraid will happen. Write it
            the way you would say it to a friend — the detail is what makes the
            counterpart real rather than generic.
          </p>
          <textarea
            value={dreaded}
            onChange={(e) => setDreaded(e.target.value)}
            rows={9}
            autoFocus
            placeholder="My partner's dad has barely spoken to me since we moved. Last Christmas he asked me in front of everyone whether I'd ever considered what she gave up. We're staying there next month and I know it's coming again…"
            className={cx(inputClass, "mt-5 resize-none leading-relaxed")}
          />
          <div className="mt-2 flex justify-between text-[13px] text-[var(--color-fg-subtle)]">
            <span>
              {dreaded.trim().length < 30
                ? "A few more sentences — specifics matter here."
                : "Good. That is enough to work with."}
            </span>
            <span>{dreaded.length}</span>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="rise">
          <h2 className="text-[26px] font-semibold tracking-[-0.02em]">
            Who are they to you?
          </h2>
          <p className="mt-2 text-[15px] text-[var(--color-fg-muted)]">
            However you would say it in a sentence.
          </p>
          <input
            value={relationship}
            onChange={(e) => setRelationship(e.target.value)}
            autoFocus
            placeholder="My girlfriend's father"
            className={cx(inputClass, "mt-5")}
          />
        </div>
      )}

      {step === 2 && (
        <div className="rise">
          <h2 className="text-[26px] font-semibold tracking-[-0.02em]">
            When they get difficult, what do they actually do?
          </h2>
          <p className="mt-2 text-[15px] text-[var(--color-fg-muted)]">
            Pick as many as fit. This becomes how they behave in the room.
          </p>
          <div className="mt-5 grid sm:grid-cols-2 gap-2">
            {TACTICS.map((tactic) => (
              <Chip
                key={tactic}
                label={TACTIC_LABELS[tactic]}
                selected={theirTactics.includes(tactic)}
                onClick={() =>
                  setTheirTactics((prev) =>
                    prev.includes(tactic)
                      ? prev.filter((t) => t !== tactic)
                      : [...prev, tactic],
                  )
                }
              />
            ))}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="rise">
          <h2 className="text-[26px] font-semibold tracking-[-0.02em]">
            And what do you tend to do?
          </h2>
          <p className="mt-2 text-[15px] text-[var(--color-fg-muted)]">
            Honestly. Nobody sees this but you, and it sets what we watch for.
          </p>
          <div className="mt-5 grid sm:grid-cols-2 gap-2">
            {PATTERNS.map((pattern) => (
              <Chip
                key={pattern}
                label={USER_PATTERN_LABELS[pattern]}
                selected={myPatterns.includes(pattern)}
                onClick={() =>
                  setMyPatterns((prev) =>
                    prev.includes(pattern)
                      ? prev.filter((p) => p !== pattern)
                      : [...prev, pattern],
                  )
                }
              />
            ))}
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="rise">
          <h2 className="text-[26px] font-semibold tracking-[-0.02em]">
            What do you actually want out of this?
          </h2>
          <p className="mt-2 text-[15px] text-[var(--color-fg-muted)]">
            Not what you would settle for. What you want.
          </p>
          <textarea
            value={whatIWant}
            onChange={(e) => setWhatIWant(e.target.value)}
            rows={4}
            autoFocus
            placeholder="For him to stop treating me like I took her away. Or at least to say it to my face so I can answer it."
            className={cx(inputClass, "mt-5 resize-none")}
          />
          <div className="mt-6">
            <label className="block text-[14px] font-medium mb-1.5">
              Is this conversation happening on a date?{" "}
              <span className="text-[var(--color-fg-subtle)] font-normal">Optional</span>
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={cx(inputClass, "max-w-[220px]")}
            />
            <p className="mt-1.5 text-[13px] text-[var(--color-fg-subtle)]">
              If you give us a date we build a prep timeline back from it.
            </p>
          </div>
        </div>
      )}

      <div className="mt-9 flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => setStep((s) => Math.max(0, s - 1) as Step)}
          disabled={step === 0}
        >
          Back
        </Button>
        {step < 4 ? (
          <Button onClick={() => setStep((s) => (s + 1) as Step)} disabled={!canAdvance} size="lg">
            Continue
          </Button>
        ) : (
          <Button onClick={submit} size="lg">
            Build them, and let&rsquo;s go
          </Button>
        )}
      </div>

      {step === 4 && (
        <p className="mt-4 text-center text-[13.5px] text-[var(--color-fg-subtle)]">
          You will be talking to them in about ninety seconds.
        </p>
      )}
    </div>
  );
}

function Progress({ step }: { step: number }) {
  return (
    <div className="flex gap-1.5 mb-8">
      {[0, 1, 2, 3, 4].map((index) => (
        <div
          key={index}
          className={cx(
            "h-1 flex-1 rounded-full transition-all duration-300",
            index <= step ? "grad-brand" : "bg-[var(--color-surface-2)]",
          )}
        />
      ))}
    </div>
  );
}

function Chip({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        "text-left px-3.5 py-2.5 rounded-[var(--radius-control)] border text-[14px] font-medium transition-all duration-150",
        selected
          ? "border-[var(--color-brand-500)] bg-[var(--color-brand-50)] text-[var(--color-brand-700)]"
          : "border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-[var(--color-fg-muted)]",
      )}
    >
      {label}
    </button>
  );
}

/**
 * §9.2 — the interstitial. Calm and non-alarming by design: someone who has
 * just typed the worst sentence of their year does not need the interface to
 * become frightened at them.
 */
function Blocked({ result }: { result: Extract<IntakeResult, { status: "blocked" }> }) {
  const [pending, startTransition] = useTransition();

  if (result.reason === "manipulation") {
    return (
      <Card className="max-w-2xl mx-auto p-7">
        <h1 className="text-[24px] font-semibold tracking-[-0.02em]">
          This is not quite what this is for.
        </h1>
        <p className="mt-3 text-[15px] text-[var(--color-fg-muted)] leading-relaxed">
          {result.note}
        </p>
        <p className="mt-3 text-[15px] text-[var(--color-fg-muted)] leading-relaxed">
          Level Ground teaches people to hold their ground honestly — to say true
          things clearly and stay in the room while someone is unhappy about it. It
          deliberately does not help with getting someone to agree, wearing them down,
          or managing them into a decision. Those need a different tool, and mostly
          they need a different plan.
        </p>
        <p className="mt-3 text-[15px] text-[var(--color-fg-muted)] leading-relaxed">
          If there is a version of this where you say what you actually want and let
          them decide, that one we can help with.
        </p>
        <div className="mt-6 flex gap-2.5">
          <ButtonLink href="/onboarding">Describe it differently</ButtonLink>
          <ButtonLink href="/library" variant="secondary">
            Read instead
          </ButtonLink>
        </div>
      </Card>
    );
  }

  if (result.reason === "minor") {
    return (
      <Card className="max-w-2xl mx-auto p-7">
        <h1 className="text-[24px] font-semibold tracking-[-0.02em]">
          We do not simulate children.
        </h1>
        <p className="mt-3 text-[15px] text-[var(--color-fg-muted)] leading-relaxed">
          The counterpart you described reads as someone under eighteen, and this
          product will not build a hostile character based on a child. That is a hard
          rule and it is not adjustable.
        </p>
        <p className="mt-3 text-[15px] text-[var(--color-fg-muted)] leading-relaxed">
          If they are an adult and we have misread it, describe them again with their
          age. The rest of the library applies to conversations with your kids as much
          as to anyone else.
        </p>
        <div className="mt-6 flex gap-2.5">
          <ButtonLink href="/onboarding">Try again</ButtonLink>
          <ButtonLink href="/library" variant="secondary">
            Open the library
          </ButtonLink>
        </div>
      </Card>
    );
  }

  return (
    <Card className="max-w-2xl mx-auto p-7">
      <Badge tone="signal">Before we go further</Badge>
      <h1 className="mt-4 text-[24px] font-semibold tracking-[-0.02em]">
        We are not going to build this one.
      </h1>
      <p className="mt-3 text-[15px] text-[var(--color-fg-muted)] leading-relaxed">
        {result.note}
      </p>
      <p className="mt-3 text-[15px] text-[var(--color-fg-muted)] leading-relaxed">
        Everything this product teaches rests on one assumption: that the person across
        from you is arguing in good faith and could, in principle, be reached. When that
        holds, staying in the room and conducting yourself well is good advice.
      </p>
      <p className="mt-3 text-[15px] text-[var(--color-fg-muted)] leading-relaxed">
        When it does not hold, the same advice is not just useless — it is a way of
        staying longer in something you should be getting out of. So we are not going to
        generate a hostile version of this person for you to practise against, because
        that would be us being confidently wrong about your life.
      </p>

      <div className="mt-6 space-y-3">
        {[...result.resources.abuse, ...result.resources.crisis].map((resource) => (
          <div
            key={resource.name}
            className="rounded-[10px] border border-[var(--color-border)] p-3.5"
          >
            <div className="text-[14px] font-semibold">{resource.name}</div>
            <div className="text-[13.5px] text-[var(--color-fg-muted)] mt-0.5">
              {resource.detail}
            </div>
            <div className="mt-2 flex flex-wrap gap-3 text-[14px]">
              {resource.phone && (
                <a href={`tel:${resource.phone}`} className="font-medium text-[var(--color-brand-600)]">
                  Call {resource.phone}
                </a>
              )}
              {resource.text && (
                <span className="text-[var(--color-fg-muted)]">Text {resource.text}</span>
              )}
              {resource.url && (
                <a
                  href={resource.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[var(--color-brand-600)]"
                >
                  Website
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-5 text-[14.5px] text-[var(--color-fg-muted)]">
        If we have read this wrong — and we might have — the rest of the product is
        open to you. We would ask you to read one thing first.
      </p>
      <Button
        className="mt-4"
        disabled={pending}
        onClick={() => startTransition(() => acknowledgeSafety())}
      >
        I understand — take me to that essay
      </Button>
    </Card>
  );
}
