"use client";

import { useRef, useState } from "react";

import { Button, Card, cx, inputClass } from "@/components/ui";

import { addEntry } from "./actions";

const TYPES = [
  { value: "post_conversation", label: "After a real conversation" },
  { value: "story_audit", label: "Story audit" },
  { value: "free_note", label: "Just a note" },
];

const PROMPTS: Record<string, string> = {
  post_conversation:
    "What actually happened? What surprised you? What would you do differently — and what did you do that you would keep?",
  story_audit:
    "What happened, and what did you tell yourself it meant? Try to separate the two.",
  free_note: "Anything you want to keep.",
};

export function JournalComposer() {
  const [type, setType] = useState("post_conversation");
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <Card className="p-5">
      <form
        ref={formRef}
        action={async (formData) => {
          await addEntry(formData);
          formRef.current?.reset();
        }}
      >
        <input type="hidden" name="type" value={type} />
        <div className="flex flex-wrap gap-1.5 mb-3">
          {TYPES.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setType(option.value)}
              className={cx(
                "px-3 py-1.5 rounded-[8px] text-[13.5px] font-medium transition-colors duration-150",
                type === option.value
                  ? "bg-[var(--color-brand-50)] text-[var(--color-brand-700)]"
                  : "text-[var(--color-fg-subtle)] hover:bg-[var(--color-surface-2)]",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        <textarea
          name="content"
          rows={5}
          required
          placeholder={PROMPTS[type]}
          className={cx(inputClass, "resize-none leading-relaxed")}
        />
        <div className="mt-3">
          <Button type="submit" size="sm">
            Save entry
          </Button>
        </div>
      </form>
    </Card>
  );
}
