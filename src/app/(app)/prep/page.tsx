import Link from "next/link";

import { PageHeader } from "@/components/shell";
import { Badge, ButtonLink, Card, Empty, cx } from "@/components/ui";
import type { PrepMilestone } from "@/db";
import { requireUser } from "@/lib/auth";
import { getPrepPlan, latestSituation } from "@/lib/store";

import { GeneratePrepSheet } from "./generate-sheet";

export const metadata = { title: "Prep" };
export const dynamic = "force-dynamic";

/**
 * §5.6 — the bridge from training to life.
 *
 * The T-minus schedule is derived rather than stored: given a date, the
 * milestones are a pure function of how many days are left. Storing them would
 * mean a plan that silently goes stale the moment someone moves the date, and
 * people move the date.
 */
function buildMilestones(dateIso: string): PrepMilestone[] {
  const target = new Date(dateIso).getTime();
  const day = 24 * 60 * 60 * 1000;

  const plan: Array<{ daysOut: number; label: string; action: PrepMilestone["action"] }> = [
    { daysOut: 7, label: "Situation intake, story audit, task separation", action: "story_audit" },
    { daysOut: 3, label: "Two simulations at rising hostility", action: "simulation" },
    { daysOut: 1, label: "Prep sheet, and one unassisted run", action: "prep_sheet" },
    { daysOut: 0, label: "A short pre-brief. Purpose reset, no new tactics.", action: "pre_brief" },
  ];

  return plan.map((item) => ({
    daysOut: item.daysOut,
    label: item.label,
    action: item.action,
    dueAt: new Date(target - item.daysOut * day).toISOString(),
    completedAt: null,
  }));
}

export default async function PrepPage() {
  const user = await requireUser();
  const situation = await latestSituation(user.id);

  if (!situation) {
    return (
      <>
        <PageHeader eyebrow="Practise" title="Prep for a real conversation" />
        <Card>
          <Empty
            title="Tell us about the conversation first"
            body="Prep mode builds a countdown from the date of a real conversation — reading and rehearsal spaced out behind it, and a one-page sheet you can read in a parked car."
            action={<ButtonLink href="/onboarding">Describe my situation</ButtonLink>}
          />
        </Card>
      </>
    );
  }

  if (!situation.realConversationDate) {
    return (
      <>
        <PageHeader
          eyebrow="Practise"
          title="Prep for a real conversation"
          lede={situation.profileJson.summary}
        />
        <Card className="p-6">
          <h2 className="text-[16px] font-semibold">No date set</h2>
          <p className="mt-1.5 text-[14px] text-[var(--color-fg-muted)] max-w-2xl leading-relaxed">
            Prep mode works backwards from a date. If you know roughly when this
            conversation is happening, add it during intake and we schedule the reading
            and the rehearsals behind it — and generate the one-page sheet the day before.
          </p>
          <div className="mt-4 flex gap-2.5">
            <ButtonLink href="/onboarding">Add a date</ButtonLink>
            <ButtonLink href="/simulator" variant="secondary">
              Just practise instead
            </ButtonLink>
          </div>
        </Card>
      </>
    );
  }

  const plan = await getPrepPlan(situation.id);
  const milestones = buildMilestones(situation.realConversationDate);
  const now = Date.now();
  const daysLeft = Math.ceil(
    (new Date(situation.realConversationDate).getTime() - now) / (24 * 60 * 60 * 1000),
  );

  return (
    <>
      <PageHeader
        eyebrow="Practise"
        title={
          daysLeft > 1
            ? `${daysLeft} days out`
            : daysLeft === 1
              ? "Tomorrow"
              : daysLeft === 0
                ? "Today"
                : "That conversation has passed"
        }
        lede={situation.profileJson.summary}
      />

      {daysLeft < 0 ? (
        <Card className="p-6">
          <h2 className="text-[16px] font-semibold">How did it go?</h2>
          <p className="mt-1.5 text-[14px] text-[var(--color-fg-muted)] max-w-2xl leading-relaxed">
            This is the part people skip and it is the most valuable fifteen minutes in
            the whole product. What actually happened, what surprised you, what you would
            change — it feeds the next one.
          </p>
          <ButtonLink href="/journal" className="mt-4">
            Write the debrief
          </ButtonLink>
        </Card>
      ) : (
        <div className="grid lg:grid-cols-[1fr_340px] gap-8">
          <div>
            <h2 className="text-[14px] font-semibold uppercase tracking-[0.12em] text-[var(--color-fg-subtle)] mb-4">
              The countdown
            </h2>
            <div className="space-y-3">
              {milestones.map((milestone) => {
                const due = new Date(milestone.dueAt).getTime();
                const active = daysLeft <= milestone.daysOut;
                const past = due < now;

                return (
                  <Card
                    key={milestone.daysOut}
                    className={cx("p-5", !active && "opacity-55")}
                  >
                    <div className="flex items-start gap-4">
                      <div
                        className={cx(
                          "shrink-0 w-14 text-center rounded-[10px] py-1.5",
                          active
                            ? "bg-[var(--color-brand-50)] text-[var(--color-brand-700)]"
                            : "bg-[var(--color-surface-2)] text-[var(--color-fg-subtle)]",
                        )}
                      >
                        <div className="text-[16px] font-semibold tabular-nums leading-none">
                          {milestone.daysOut === 0 ? "2h" : `T-${milestone.daysOut}`}
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[14.5px] font-medium">{milestone.label}</p>
                        <p className="text-[13px] text-[var(--color-fg-subtle)] mt-0.5">
                          {new Date(milestone.dueAt).toLocaleDateString([], {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                          })}
                        </p>
                        {active && (
                          <div className="mt-2.5">
                            {milestone.action === "story_audit" && (
                              <Link
                                href="/drills/story-auditor"
                                className="text-[14px] font-medium text-[var(--color-brand-600)]"
                              >
                                Run the story audit →
                              </Link>
                            )}
                            {milestone.action === "simulation" && (
                              <Link
                                href="/simulator"
                                className="text-[14px] font-medium text-[var(--color-brand-600)]"
                              >
                                Run a simulation →
                              </Link>
                            )}
                            {milestone.action === "prep_sheet" && (
                              <span className="text-[14px] text-[var(--color-fg-muted)]">
                                Generate your sheet →
                              </span>
                            )}
                            {milestone.action === "pre_brief" && (
                              <span className="text-[14px] text-[var(--color-fg-muted)]">
                                Purpose reset. No new information today.
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      {past && active && <Badge tone="neutral">Due</Badge>}
                    </div>
                  </Card>
                );
              })}
            </div>

            {daysLeft <= 1 && (
              <Card className="mt-5 p-5 bg-[var(--color-brand-50)] border-[var(--color-brand-200)]">
                <h3 className="text-[15px] font-semibold">The pre-brief</h3>
                <p className="mt-1.5 text-[14.5px] text-[var(--color-fg-muted)] leading-relaxed">
                  No new tactics today. You know what you know. The only thing worth
                  doing now is remembering what you are actually there to do — and that
                  their reaction was never yours to arrange.
                </p>
              </Card>
            )}
          </div>

          <div>
            <h2 className="text-[14px] font-semibold uppercase tracking-[0.12em] text-[var(--color-fg-subtle)] mb-4">
              Your prep sheet
            </h2>
            <GeneratePrepSheet
              situationId={situation.id}
              existing={plan?.prepSheetJson ?? null}
            />
          </div>
        </div>
      )}
    </>
  );
}
