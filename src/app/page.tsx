import Link from "next/link";
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  Gauge,
  Route,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { Logo } from "@/components/shell";
import { ThemeToggle } from "@/components/theme";
import { Badge, ButtonLink, Card } from "@/components/ui";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--color-canvas)]">
      {/* ── Nav ─────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 glass border-b border-[var(--color-border)]">
        <div className="mx-auto max-w-6xl px-6 h-[68px] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="font-semibold text-[16px] tracking-[-0.02em]">Level Ground</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/library"
              className="hidden sm:inline-flex h-10 items-center px-4 text-[14.5px] font-medium text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] transition-colors"
            >
              Library
            </Link>
            <ThemeToggle className="mr-1" />
            <ButtonLink href="/onboarding" size="sm">
              Start free
            </ButtonLink>
          </div>
        </div>
      </header>

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <section className="relative aurora overflow-hidden">
        <div className="absolute inset-0 grid-bg pointer-events-none" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-6 pt-24 pb-20 sm:pt-32 sm:pb-28">
          <div className="max-w-3xl">
            <Badge tone="brand" icon={AudioLines} className="rise">
              Voice rehearsal
            </Badge>

            <h1 className="display-1 mt-6 rise rise-1">
              Have the conversation
              <br />
              <span className="grad-text">before you have to.</span>
            </h1>

            <p className="mt-7 text-[19px] sm:text-[21px] text-[var(--color-fg-muted)] leading-relaxed max-w-2xl rise rise-2">
              Describe the conversation you are dreading. Ninety seconds later you are
              talking out loud to a convincing, hostile version of that person — and they
              are not being fair to you.
            </p>

            <p className="mt-5 text-[17px] text-[var(--color-fg-muted)] leading-relaxed max-w-xl rise rise-3">
              Afterwards you are told something true about your own conduct that you had
              not noticed. That is the product.
            </p>

            <div className="mt-10 flex flex-col sm:flex-row gap-3 rise rise-4">
              <ButtonLink href="/onboarding" size="lg">
                Describe my situation
                <ArrowRight className="w-[18px] h-[18px]" strokeWidth={2.25} />
              </ButtonLink>
              <ButtonLink href="/simulator" variant="secondary" size="lg">
                Try a scenario
              </ButtonLink>
            </div>

            <p className="mt-5 text-[14px] text-[var(--color-fg-subtle)] rise rise-4">
              No account needed. Nothing you write is used to train anything.
            </p>
          </div>
        </div>
      </section>

      {/* ── Thesis ──────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-6 py-20 sm:py-28">
        <div className="max-w-3xl">
          <div className="eyebrow">What this teaches</div>
          <p className="mt-5 reading text-[26px] sm:text-[31px] leading-[1.35] max-w-[24ch] sm:max-w-[34ch]">
            The inner work removes the need to win. The outer work gives you something
            useful to do with the space that opens up.
          </p>
        </div>

        <div className="mt-14 grid md:grid-cols-2 gap-5">
          <Card lit className="p-8">
            <span className="grid place-items-center w-11 h-11 rounded-xl bg-[var(--color-brand-50)] mb-5">
              <Sparkles className="w-5 h-5 text-[var(--color-brand-600)]" strokeWidth={2} />
            </span>
            <h3 className="text-[19px] font-semibold tracking-[-0.02em]">The inner game</h3>
            <p className="mt-3 text-[15.5px] text-[var(--color-fg-muted)] leading-relaxed">
              Whether you told the truth is your task. Whether he respects you for it is
              his. Most of what makes hard conversations unbearable is trying to control
              something that was never yours — and needing to be liked is audible from
              across a table.
            </p>
          </Card>

          <Card lit className="p-8">
            <span className="grid place-items-center w-11 h-11 rounded-xl bg-[var(--color-brand-50)] mb-5">
              <ShieldCheck className="w-5 h-5 text-[var(--color-brand-600)]" strokeWidth={2} />
            </span>
            <h3 className="text-[19px] font-semibold tracking-[-0.02em]">The outer game</h3>
            <p className="mt-3 text-[15.5px] text-[var(--color-fg-muted)] leading-relaxed">
              When a conversation turns hostile the content is rarely the problem — safety
              failed first. Concede facts fast, decline interpretations once, say what you
              do not mean before what you do, and stop arguing the instance on the third
              repetition.
            </p>
          </Card>
        </div>
      </section>

      {/* ── Two ways in ─────────────────────────────────────────────────── */}
      <section className="border-y border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
          <h2 className="display-2 max-w-xl">Two ways to use it</h2>

          <div className="mt-12 grid md:grid-cols-2 gap-5">
            <Card className="p-8">
              <div className="flex items-center gap-3 mb-5">
                <span className="grid place-items-center w-10 h-10 rounded-xl grad-brand shadow-[var(--shadow-sm)]">
                  <Route className="w-[18px] h-[18px] text-white" strokeWidth={2.25} />
                </span>
                <Badge tone="brand">Guided</Badge>
              </div>
              <h3 className="text-[20px] font-semibold tracking-[-0.02em]">
                Work through a programme
              </h3>
              <p className="mt-3 text-[15.5px] text-[var(--color-fg-muted)] leading-relaxed">
                Read a short piece. Drill the move in two minutes. Run it against someone
                who will not make it easy, and read what you actually did. Then the next
                one.
              </p>
              <ul className="mt-6 space-y-2.5">
                {[
                  "Foundations: The Inner Game",
                  "The Hostile Interlocutor",
                  "Meeting the Family",
                  "Upward Conversations",
                  "Holding a Boundary",
                ].map((t) => (
                  <li key={t} className="flex items-center gap-2.5 text-[15px] text-[var(--color-fg-muted)]">
                    <span className="w-1.5 h-1.5 rounded-full grad-brand shrink-0" />
                    {t}
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="p-8">
              <div className="flex items-center gap-3 mb-5">
                <span className="grid place-items-center w-10 h-10 rounded-xl grad-brand shadow-[var(--shadow-sm)]">
                  <AudioLines className="w-[18px] h-[18px] text-white" strokeWidth={2.25} />
                </span>
                <Badge tone="brand">Direct</Badge>
              </div>
              <h3 className="text-[20px] font-semibold tracking-[-0.02em]">
                Just practise the hard one
              </h3>
              <p className="mt-3 text-[15.5px] text-[var(--color-fg-muted)] leading-relaxed">
                You have something specific coming. Describe it, and we build that person:
                their version of events, what sets them off, what actually reaches them —
                and the thing underneath it they would never say.
              </p>
              <p className="mt-4 text-[15.5px] text-[var(--color-fg-muted)] leading-relaxed">
                Give us the date and we schedule the reading and rehearsals behind it, then
                hand you a one-page sheet you can read in a parked car.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* ── Prosody ─────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-6 py-20 sm:py-28">
        <div className="grid lg:grid-cols-2 gap-14 items-center">
          <div>
            <div className="eyebrow mb-4">Measured, not guessed</div>
            <h2 className="display-2">
              It hears <span className="grad-text">how</span> you sounded, not just what
              you said.
            </h2>
            <p className="mt-6 text-[17px] text-[var(--color-fg-muted)] leading-relaxed">
              Composure, deference and warmth are audible long before they show up in a
              transcript. Every session measures your vocal expression turn by turn, and
              compares your steadiest moments against the moments the counterpart was at
              their worst.
            </p>
            <p className="mt-4 text-[17px] text-[var(--color-fg-muted)] leading-relaxed">
              Which is how the debrief can tell you something you did not know — that your
              turn length doubles when they bring up the past, or that you held your
              composure and lost all your warmth doing it.
            </p>
          </div>

          <Card lit className="p-8 shadow-[var(--shadow-lg)]">
            <div className="flex items-center gap-2 mb-6">
              <Gauge className="w-4 h-4 text-[var(--color-fg-subtle)]" strokeWidth={2} />
              <span className="text-[13px] font-semibold uppercase tracking-[0.09em] text-[var(--color-fg-subtle)]">
                From a debrief
              </span>
            </div>
            <p className="reading text-[20px] leading-[1.55]">
              &ldquo;You conceded every fact he raised, quickly and without hedging — that
              is the hardest thing on this list and you did it three times. Then at 6:20
              you asked him whether that was fair, and the question gave him the casting
              vote on your own account of events.&rdquo;
            </p>
            <div className="mt-8 pt-7 border-t border-[var(--color-border)] space-y-5">
              <MiniMeter label="Conceding facts" value={82} />
              <MiniMeter label="Approval-seeking" value={41} signal />
              <MiniMeter label="Warmth" value={64} />
            </div>
          </Card>
        </div>
      </section>

      {/* ── Limits ──────────────────────────────────────────────────────── */}
      <section className="border-t border-[var(--color-border)]">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2.5 mb-4">
              <BookOpen className="w-[18px] h-[18px] text-[var(--color-fg-subtle)]" strokeWidth={2} />
              <h2 className="text-[19px] font-semibold tracking-[-0.02em]">
                Where this does not apply
              </h2>
            </div>
            <p className="text-[15.5px] text-[var(--color-fg-muted)] leading-relaxed">
              Everything here assumes a counterpart arguing in good faith who can, in
              principle, be reached. With an abuser, someone in active addiction, or
              someone with a stake in your failure, the right move is usually to leave the
              conversation rather than improve it. We screen for that at intake, and when
              we see it we decline to build the simulation and point you somewhere more
              useful.
            </p>
            <p className="mt-4 text-[14px] text-[var(--color-fg-subtle)]">
              Communication skills training, not mental-health treatment.
            </p>
            <Link
              href="/library/read/where-this-framework-breaks"
              className="mt-5 inline-flex items-center gap-1.5 text-[15px] font-medium text-[var(--color-brand-600)] hover:gap-2.5 transition-all"
            >
              Read the limits in full
              <ArrowRight className="w-4 h-4" strokeWidth={2.25} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-t border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="absolute inset-0 aurora pointer-events-none" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-6 py-24 text-center">
          <h2 className="display-2 max-w-2xl mx-auto">
            What conversation are you dreading?
          </h2>
          <p className="mt-5 text-[18px] text-[var(--color-fg-muted)] max-w-xl mx-auto leading-relaxed">
            Describe it once. You will be talking to them in about ninety seconds.
          </p>
          <ButtonLink href="/onboarding" size="lg" className="mt-9">
            Start
            <ArrowRight className="w-[18px] h-[18px]" strokeWidth={2.25} />
          </ButtonLink>
        </div>
      </section>

      <footer className="border-t border-[var(--color-border)]">
        <div className="mx-auto max-w-6xl px-6 py-10 flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-2.5">
            <Logo />
            <span className="text-[14px] font-medium text-[var(--color-fg-muted)]">
              Level Ground
            </span>
          </div>
          <p className="text-[14px] text-[var(--color-fg-subtle)] max-w-xl leading-relaxed">
            Original writing throughout. Not affiliated with, endorsed by, or licensed
            from any of the authors whose work informed the underlying ideas.
          </p>
        </div>
      </footer>
    </div>
  );
}

function MiniMeter({
  label,
  value,
  signal,
}: {
  label: string;
  value: number;
  signal?: boolean;
}) {
  return (
    <div>
      <div className="flex justify-between text-[14px] mb-2">
        <span className="text-[var(--color-fg-muted)]">{label}</span>
        <span className="font-semibold tabular-nums">{value}</span>
      </div>
      <div className="h-2 rounded-full bg-[var(--color-surface-2)] overflow-hidden">
        <div
          className={signal ? "h-full bg-[var(--color-signal)]" : "h-full grad-brand"}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}
