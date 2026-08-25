import { PageHeader } from "@/components/shell";
import { Badge, Card, Empty } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { listJournal } from "@/lib/store";

import { JournalComposer } from "./composer";

export const metadata = { title: "Journal" };
export const dynamic = "force-dynamic";

const TYPE_LABELS: Record<string, string> = {
  story_audit: "Story audit",
  session_note: "Session note",
  free_note: "Note",
  post_conversation: "After the real one",
};

export default async function JournalPage() {
  const user = await requireUser();
  const entries = await listJournal(user.id);

  return (
    <>
      <PageHeader
        eyebrow="Review"
        title="Journal"
        lede="Private, encrypted, and never used to train anything. Write down what actually happened — the real conversations are the ones worth keeping notes on."
      />

      <div className="max-w-3xl">
        <JournalComposer />

        <div className="mt-8 space-y-3">
          {entries.length === 0 ? (
            <Card>
              <Empty
                title="Nothing written yet"
                body="After a real conversation, come back and write what happened, what surprised you, and what you would change. It is the single most useful thing you can do with fifteen minutes."
              />
            </Card>
          ) : (
            entries.map((entry) => (
              <Card key={entry.id} className="p-5">
                <div className="flex items-center gap-2.5 mb-2.5">
                  <Badge tone="neutral">{TYPE_LABELS[entry.type] ?? entry.type}</Badge>
                  <span className="text-[13px] text-[var(--color-fg-subtle)]">
                    {new Date(entry.createdAt).toLocaleDateString([], {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <p className="reading text-[16px] whitespace-pre-wrap">{entry.content}</p>
              </Card>
            ))
          )}
        </div>
      </div>
    </>
  );
}
