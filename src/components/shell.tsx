"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  CalendarClock,
  LayoutDashboard,
  LineChart,
  Menu,
  Mic,
  NotebookPen,
  Settings,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";

import { ThemeToggle } from "./theme";
import { cx } from "./ui";

/**
 * The application shell.
 *
 * Navigation is grouped by what the user is trying to do right now, not by
 * the content taxonomy in §4. Someone opening this app is in one of three
 * modes: they want to be walked through something, they want to practise a
 * specific thing, or they have a real conversation coming.
 */

type Item = { href: string; label: string; icon: LucideIcon };

const GROUPS: Array<{ label: string | null; items: Item[] }> = [
  { label: null, items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }] },
  {
    label: "Learn",
    items: [
      { href: "/library", label: "Mind & Talk", icon: BookOpen },
      { href: "/drills", label: "Drills", icon: Zap },
    ],
  },
  {
    label: "Practise",
    items: [
      { href: "/simulator", label: "Simulator", icon: Mic },
      { href: "/prep", label: "Prep for a real one", icon: CalendarClock },
    ],
  },
  {
    label: "Review",
    items: [
      { href: "/progress", label: "Progress", icon: LineChart },
      { href: "/journal", label: "Journal", icon: NotebookPen },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="flex flex-col h-full">
      <div className="px-5 h-[68px] flex items-center gap-3 shrink-0">
        <Logo />
        <span className="font-semibold text-[16px] tracking-[-0.02em]">Level Ground</span>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-6">
        {GROUPS.map((group, index) => (
          <div key={group.label ?? index}>
            {group.label && (
              <div className="px-3 mb-2 text-[12.5px] font-semibold uppercase tracking-[0.11em] text-[var(--color-fg-subtle)]">
                {group.label}
              </div>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      prefetch
                      onClick={() => setOpen(false)}
                      className={cx(
                        "group relative flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-[14.5px] font-medium",
                        "transition-all duration-200 ease-[var(--ease-out)]",
                        active
                          ? "bg-[var(--color-elevated)] text-[var(--color-fg)] shadow-[var(--shadow-xs)]"
                          : "text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-elevated)]/60",
                      )}
                    >
                      {active && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full grad-brand" />
                      )}
                      <item.icon
                        className={cx(
                          "w-[18px] h-[18px] shrink-0 transition-colors",
                          active
                            ? "text-[var(--color-brand-600)]"
                            : "text-[var(--color-fg-subtle)] group-hover:text-[var(--color-fg-muted)]",
                        )}
                        strokeWidth={2}
                      />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className="p-3 border-t border-[var(--color-border)] shrink-0 space-y-1">
        <div className="flex items-center justify-between px-3 pb-2">
          <span className="text-[13px] font-medium text-[var(--color-fg-subtle)]">Theme</span>
          <ThemeToggle />
        </div>
        <Link
          href="/settings"
          className={cx(
            "flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-[14.5px] font-medium transition-colors duration-200",
            pathname.startsWith("/settings")
              ? "bg-[var(--color-elevated)] text-[var(--color-fg)] shadow-[var(--shadow-xs)]"
              : "text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-elevated)]/60",
          )}
        >
          <Settings className="w-[18px] h-[18px] text-[var(--color-fg-subtle)]" strokeWidth={2} />
          Settings
        </Link>
      </div>
    </nav>
  );

  return (
    <>
      {/* §7 — drills, reading, prep sheets and voice sessions all have to work
          on a phone. A meaningful share of usage is someone in a parked car. */}
      <div className="lg:hidden sticky top-0 z-40 h-16 glass border-b border-[var(--color-border)] flex items-center justify-between px-5">
        <div className="flex items-center gap-2.5">
          <Logo />
          <span className="font-semibold text-[15px] tracking-[-0.02em]">Level Ground</span>
        </div>
        <div className="flex items-center gap-2">
        <ThemeToggle />
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          className="w-10 h-10 grid place-items-center rounded-[10px] hover:bg-[var(--color-surface-2)] transition-colors"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden fixed inset-0 top-16 z-30 bg-[var(--color-surface)]">{nav}</div>
      )}

      <aside className="hidden lg:block fixed inset-y-0 left-0 w-[264px] border-r border-[var(--color-border)] bg-[var(--color-surface)] z-30">
        {nav}
      </aside>
    </>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cx(
        "grid place-items-center w-8 h-8 rounded-[10px] grad-brand shadow-[var(--shadow-sm)]",
        className,
      )}
    >
      {/* Two marks finding the same level — the product's thesis, small. */}
      <svg viewBox="0 0 20 20" fill="none" className="w-[18px] h-[18px]">
        <path d="M3.5 13.5h13" stroke="white" strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="7" cy="7.5" r="2.1" stroke="white" strokeWidth="1.7" />
        <circle cx="13" cy="7.5" r="2.1" stroke="white" strokeWidth="1.7" />
      </svg>
    </span>
  );
}

export function PageHeader({
  eyebrow,
  title,
  lede,
  actions,
}: {
  eyebrow?: string;
  title: string;
  lede?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-10 flex flex-wrap items-end justify-between gap-6">
      <div className="min-w-0">
        {eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}
        <h1 className="display-2">{title}</h1>
        {lede && (
          <p className="mt-3 text-[17px] text-[var(--color-fg-muted)] max-w-2xl leading-relaxed">
            {lede}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2.5">{actions}</div>}
    </header>
  );
}
