import Link from "next/link";
import { Flame, Lock, Mic, ShieldCheck, Sparkles } from "lucide-react";

import { Artwork, artFor } from "@/components/artwork";
import { Button, cx } from "@/components/ui";
import {
  LIBRARY_PERSONAS,
  LIBRARY_PERSONA_ORDER,
} from "@/lib/persona/library";
import { requireUser } from "@/lib/auth";
import { checkCooldown, latestSituation, listPersonas } from "@/lib/store";

import { beginSession } from "./actions";
import { DifficultyPicker, HostilityDial } from "./controls";

export const metadata = { title: "Simulator" };
export const dynamic = "force-dynamic";

/**
 * Character select.
 *
 * Choosing who to face is the natural shape of this screen, and it was
 * previously a set of paragraphs describing each counterpart. A blurb is a bad
 * way to convey "this person will be unpleasant to you for five minutes" —
 * a face, a name, a relationship and a hostility rating do it in a glance.
 *
 * The quote is the one piece of prose worth keeping: hearing how they talk is
 * how you decide whether you are ready for them.
 */
export default async function SimulatorPage() {
  const user = await requireUser();
  const [situation, personas, cooldown] = await Promise.all([
    latestSituation(user.id),
    listPersonas(user.id),
    checkCooldown(user.id),
  ]);

  const own = situation
    ? personas.find((p) => p.derivedFromSituationId === situation.id)
    : null;

  if (cooldown.blocked && cooldown.until) {
    return (
      <div className="max-w-md mx-auto text-center py-20">
        <span className="inline-grid place-items-center w-20 h-20 rounded-full bg-[var(--color-signal-bg)] mb-6">
          <Lock className="w-9 h-9 text-[var(--color-signal)]" strokeWidth={2} />
        </span>
        <h1 className="display-3">Take a break first.</h1>
        <p className="mt-3 text-[15.5px] text-[var(--color-fg-muted)] leading-relaxed">
          You have run several hostile sessions close together. The simulator reopens at{" "}
          {cooldown.until.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.
        </p>
        <div className="mt-7 flex gap-3 justify-center">
          <Link href="/library">
            <Button>Read something</Button>
          </Link>
          <Link href="/drills">
            <Button variant="secondary">Drill</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <header className="mb-8">
        <h1 className="heading">Who are you talking to?</h1>
        <p className="mt-1.5 text-[15px] text-[var(--color-fg-subtle)]">
          They speak first. They will not be fair.
        </p>
      </header>

      {/* ── Your own counterpart ────────────────────────────────────────── */}
      {own ? (
        <form action={beginSession} className="mb-10">
          <input type="hidden" name="source" value="situation" />
          <div className="card card-lit overflow-hidden">
            <div className="flex flex-col sm:flex-row">
              <div className="relative sm:w-[260px] h-[160px] sm:h-auto shrink-0 bg-[var(--color-surface)]">
                <Artwork kind="pressure" seed={own.id.length} />
                <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[var(--color-elevated)] hidden sm:block" />
                <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--color-elevated)] shadow-[var(--shadow-sm)] text-[12px] font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--color-brand-600)]" strokeWidth={2.5} />
                  Yours
                </span>
              </div>

              <div className="flex-1 min-w-0 p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="display-3">{own.configJson.name}</h2>
                    <p className="text-[14.5px] text-[var(--color-fg-subtle)]">
                      {own.configJson.relationship}
                    </p>
                  </div>
                  <Hostility level={own.configJson.hostility} />
                </div>

                <p className="reading text-[17px] mt-4">
                  &ldquo;{own.configJson.grievance}&rdquo;
                </p>

                <div className="mt-6 pt-5 border-t border-[var(--color-border)] flex flex-wrap items-end gap-5">
                  <DifficultyPicker />
                  <Button type="submit" size="lg" className="ml-auto">
                    <Mic className="w-[18px] h-[18px]" strokeWidth={2.5} />
                    Start
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="card p-8 text-center mb-10">
          <h2 className="display-3">Build your own counterpart</h2>
          <p className="mt-2.5 text-[15px] text-[var(--color-fg-muted)] max-w-lg mx-auto leading-relaxed">
            Describe the conversation you are dreading and we build that specific person —
            their version of events, what sets them off, and what actually reaches them.
          </p>
          <Link href="/onboarding" className="inline-block mt-6">
            <Button size="lg">Describe my situation</Button>
          </Link>
        </div>
      )}

      {/* ── Pre-built ───────────────────────────────────────────────────── */}
      <h2 className="eyebrow mb-4">Or pick someone</h2>

      <div className="grid md:grid-cols-3 gap-5">
        {LIBRARY_PERSONA_ORDER.map((key) => {
          const p = LIBRARY_PERSONAS[key];
          return (
            <form key={key} action={beginSession} className="h-full">
              <input type="hidden" name="source" value="library" />
              <input type="hidden" name="personaKey" value={key} />

              <div className="card card-hover card-lit overflow-hidden h-full flex flex-col">
                <div className="relative h-[132px] bg-[var(--color-surface)]">
                  <Artwork kind={artFor(key)} seed={key.length} />
                  <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-elevated)] via-transparent to-transparent" />
                  <span className="absolute bottom-3 right-3">
                    <Hostility level={p.hostility} />
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="display-3 leading-none">{p.name}</h3>
                  <p className="mt-1.5 text-[13.5px] text-[var(--color-fg-subtle)]">
                    {p.relationship}
                  </p>

                  <p className="reading text-[15.5px] mt-3.5 flex-1 line-clamp-3">
                    &ldquo;{p.openingLine}&rdquo;
                  </p>

                  <div className="mt-5 space-y-3.5">
                    <HostilityDial defaultValue={p.hostility} />
                    <DifficultyPicker compact />
                    <Button type="submit" className="w-full">
                      <Mic className="w-4 h-4" strokeWidth={2.5} />
                      Talk to {p.name}
                    </Button>
                  </div>
                </div>
              </div>
            </form>
          );
        })}
      </div>

      <p className="mt-8 flex items-start gap-2.5 text-[13.5px] text-[var(--color-fg-subtle)] max-w-2xl leading-relaxed">
        <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={2} />
        <span>
          The voice is an AI playing a character. Sessions are private, audio is deleted
          after 30 days, and nothing here trains anything.{" "}
          <Link href="/settings" className="text-[var(--color-brand-600)] font-medium hover:underline">
            Manage your data
          </Link>
          .
        </span>
      </p>
    </>
  );
}

/** Hostility as flames. Five pips would read as a rating; flames read as heat. */
function Hostility({ level }: { level: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5 px-2 py-1 rounded-full bg-[var(--color-elevated)] shadow-[var(--shadow-sm)]"
      title={`Hostility ${level}/5`}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <Flame
          key={i}
          className={cx(
            "w-[13px] h-[13px]",
            i <= level ? "text-[var(--color-signal)]" : "text-[var(--color-border-strong)]",
          )}
          strokeWidth={2.5}
          fill={i <= level ? "currentColor" : "none"}
        />
      ))}
    </span>
  );
}
