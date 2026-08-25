"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { ThemeProvider as NextThemeProvider, useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { cx } from "@/components/ui";

/**
 * Theming.
 *
 * `next-themes` was already a dependency and was never wired up, so the app
 * followed the operating system with no way to override it. The stylesheet was
 * always ready for this: every token is redefined under both
 * `prefers-color-scheme: dark` and `:root[data-theme="dark"]`, and the media
 * query is guarded with `:not([data-theme="light"])` so an explicit light
 * choice beats a dark OS.
 *
 * `attribute="data-theme"` is therefore not a default — it is the contract the
 * CSS already expects. Switching it to next-themes' `class` default would
 * silently disable every dark token in the file.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemeProvider
      attribute="data-theme"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </NextThemeProvider>
  );
}

const OPTIONS = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "system", label: "System", Icon: Monitor },
  { value: "dark", label: "Dark", Icon: Moon },
] as const;

/**
 * Three states, not two.
 *
 * A two-way switch cannot express "follow the system", and dropping that
 * option means someone who has their laptop on automatic sunset gets whatever
 * they last tapped, forever. Three explicit targets are one extra tap width
 * and no ambiguity about what the app is currently doing.
 *
 * Rendering is deferred to after mount because the resolved theme is not known
 * on the server — marking the wrong segment active for one frame is a worse
 * artefact than the control arriving a frame late.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      className={cx(
        "inline-flex items-center gap-0.5 p-0.5 rounded-[var(--radius-pill)]",
        "bg-[var(--color-surface-2)] ring-1 ring-inset ring-[var(--color-border)]",
        className,
      )}
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = mounted && theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={label}
            onClick={() => setTheme(value)}
            className={cx(
              "grid place-items-center w-7 h-7 rounded-[var(--radius-pill)]",
              "transition-colors duration-150",
              active
                ? "bg-[var(--color-elevated)] text-[var(--color-brand-600)] shadow-[var(--shadow-xs)]"
                : "text-[var(--color-fg-subtle)] hover:text-[var(--color-fg)]",
            )}
          >
            <Icon className="w-[15px] h-[15px]" strokeWidth={2.1} />
          </button>
        );
      })}
    </div>
  );
}
