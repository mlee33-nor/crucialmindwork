"use client";

import { useActionState, useState, useTransition } from "react";

import { Button, cx, inputClass } from "@/components/ui";
import type { AccessibilityPrefs, VoicePrefs } from "@/db";

import { claim, deleteEverything, exportData, savePrefs } from "./actions";

export function AccountForm() {
  const [state, action, pending] = useActionState(claim, null);

  return (
    <form action={action} className="flex gap-2">
      <input
        name="email"
        type="email"
        required
        placeholder="you@example.com"
        className={cx(inputClass, "flex-1")}
      />
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
      {state?.message && (
        <p className="w-full text-[14px] text-[var(--color-fg-muted)] mt-2">
          {state.message}
        </p>
      )}
    </form>
  );
}

export function PrefsForm({
  voicePrefs,
  accessibilityPrefs,
}: {
  voicePrefs: VoicePrefs;
  accessibilityPrefs: AccessibilityPrefs;
}) {
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  return (
    <form
      action={(formData) =>
        startTransition(async () => {
          await savePrefs(formData);
          setSaved(true);
          window.setTimeout(() => setSaved(false), 2500);
        })
      }
      className="space-y-4"
    >
      <Toggle
        name="textOnly"
        defaultChecked={voicePrefs.textOnly}
        label="Text-only mode"
        hint="Every voice feature has a text path. Not only an accessibility setting — some people cannot practise out loud where they live."
      />
      <Toggle
        name="allowInterruptions"
        defaultChecked={voicePrefs.allowInterruptions}
        label="Let the counterpart interrupt me"
        hint="Realistic, and harder. Off by default."
      />
      <div className="border-t border-[var(--color-border)] pt-4 space-y-4">
        <Toggle
          name="transcriptAlwaysVisible"
          defaultChecked={accessibilityPrefs.transcriptAlwaysVisible}
          label="Keep the live transcript open"
          hint="Off by default so the session screen stays quiet."
        />
        <Toggle
          name="reducedMotion"
          defaultChecked={accessibilityPrefs.reducedMotion}
          label="Reduce motion"
          hint="Your system setting is honoured automatically; this forces it on."
        />
        <Toggle
          name="highContrast"
          defaultChecked={accessibilityPrefs.highContrast}
          label="Higher contrast"
        />
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Saving…" : "Save preferences"}
        </Button>
        {saved && <span className="text-[14px] text-[var(--color-success)]">Saved</span>}
      </div>
    </form>
  );
}

function Toggle({
  name,
  label,
  hint,
  defaultChecked,
}: {
  name: string;
  label: string;
  hint?: string;
  defaultChecked: boolean;
}) {
  return (
    <label className="flex items-start gap-3 cursor-pointer">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="mt-1 w-4 h-4 accent-[var(--color-brand-600)]"
      />
      <span>
        <span className="block text-[14px] font-medium">{label}</span>
        {hint && (
          <span className="block text-[13.5px] text-[var(--color-fg-subtle)] leading-relaxed mt-0.5">
            {hint}
          </span>
        )}
      </span>
    </label>
  );
}

export function ExportButton() {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="secondary"
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const json = await exportData();
          const blob = new Blob([json], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement("a");
          anchor.href = url;
          anchor.download = `level-ground-export-${new Date().toISOString().slice(0, 10)}.json`;
          anchor.click();
          URL.revokeObjectURL(url);
        })
      }
    >
      {pending ? "Preparing…" : "Export everything"}
    </Button>
  );
}

export function DangerZone() {
  const [confirming, setConfirming] = useState(false);
  const [text, setText] = useState("");
  const [pending, startTransition] = useTransition();

  if (!confirming) {
    return (
      <Button variant="danger" size="sm" onClick={() => setConfirming(true)}>
        Delete my account and everything in it
      </Button>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-[14.5px] font-medium">
        Type <span className="font-mono">delete</span> to confirm.
      </p>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        autoFocus
        className={cx(inputClass, "max-w-[200px]")}
      />
      <div className="flex gap-2">
        <Button
          variant="danger"
          size="sm"
          disabled={text !== "delete" || pending}
          onClick={() => startTransition(() => void deleteEverything())}
        >
          {pending ? "Deleting…" : "Delete permanently"}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
