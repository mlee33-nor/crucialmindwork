import { PageHeader } from "@/components/shell";
import { Badge, Card, Notice, SectionTitle } from "@/components/ui";
import { SAFETY_CONFIG } from "@/lib/safety/config";
import { isAnonymous, requireUser } from "@/lib/auth";

import { AccountForm, DangerZone, ExportButton, PrefsForm } from "./forms";

export const metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireUser();
  const anonymous = isAnonymous(user);

  return (
    <>
      <PageHeader eyebrow="Account" title="Settings" />

      <div className="max-w-2xl space-y-9">
        {/* ── Account ─────────────────────────────────────────────────── */}
        <section>
          <SectionTitle title="Account" />
          <Card className="p-5">
            {anonymous ? (
              <>
                <div className="flex items-center gap-2.5 mb-3">
                  <Badge tone="brand">No account yet</Badge>
                </div>
                <p className="text-[14px] text-[var(--color-fg-muted)] leading-relaxed mb-4">
                  Everything you have done is already saved and already yours — it is
                  tied to this browser. Adding an email means you can reach it from
                  another device. Nothing is migrated and nothing is lost.
                </p>
                <AccountForm />
              </>
            ) : (
              <>
                <div className="text-[12.5px] font-semibold uppercase tracking-[0.1em] text-[var(--color-fg-subtle)]">
                  Signed in as
                </div>
                <p className="mt-1 text-[15px] font-medium">{user.email}</p>
                <p className="mt-1 text-[13.5px] text-[var(--color-fg-subtle)]">
                  Since{" "}
                  {new Date(user.createdAt).toLocaleDateString([], {
                    month: "long",
                    year: "numeric",
                  })}
                </p>
              </>
            )}
          </Card>
        </section>

        {/* ── Preferences ─────────────────────────────────────────────── */}
        <section>
          <SectionTitle title="Voice and accessibility" />
          <Card className="p-5">
            <PrefsForm
              voicePrefs={user.voicePrefs}
              accessibilityPrefs={user.accessibilityPrefs}
            />
          </Card>
        </section>

        {/* ── Privacy ─────────────────────────────────────────────────── */}
        <section>
          <SectionTitle title="Your data" />
          <Card className="p-5 space-y-4">
            <div>
              <h3 className="text-[14.5px] font-semibold">What we hold, plainly</h3>
              <ul className="mt-2 space-y-1.5 text-[14.5px] text-[var(--color-fg-muted)]">
                <li className="flex gap-2">
                  <span className="text-[var(--color-brand-500)]">·</span>
                  What you wrote about your situation, and the counterpart we built from it.
                </li>
                <li className="flex gap-2">
                  <span className="text-[var(--color-brand-500)]">·</span>
                  Transcripts of your sessions, and the scoring of them.
                </li>
                <li className="flex gap-2">
                  <span className="text-[var(--color-brand-500)]">·</span>
                  Your drills, journal entries, and progress.
                </li>
                <li className="flex gap-2">
                  <span className="text-[var(--color-brand-500)]">·</span>
                  Session audio, deleted automatically after{" "}
                  {SAFETY_CONFIG.audioRetentionDays} days.
                </li>
              </ul>
            </div>

            <Notice tone="brand">
              People type the worst things in their lives into this app. Your content is
              never used to train any model, never sold, and never read by us except when
              you ask for support. The safety classifiers record only a category and a
              confidence — never your words.
            </Notice>

            <div className="pt-2">
              <ExportButton />
            </div>
          </Card>
        </section>

        {/* ── Delete ──────────────────────────────────────────────────── */}
        <section>
          <SectionTitle title="Delete everything" />
          <Card className="p-5 border-[var(--color-danger)]/25">
            <p className="text-[14.5px] text-[var(--color-fg-muted)] leading-relaxed mb-4">
              This is a hard delete, not a flag. Your account, every situation, every
              persona, every transcript, every score. It cannot be undone and there is no
              copy kept.
            </p>
            <DangerZone />
          </Card>
        </section>
      </div>
    </>
  );
}
