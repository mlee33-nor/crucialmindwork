import Link from "next/link";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { ArrowRight, type LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

/**
 * `cx` merges rather than concatenates. The old version joined strings, so a
 * caller passing `className="p-8"` to a component with `p-5` baked in got both
 * and whichever CSS came last won — which is not what anyone means.
 */
export function cx(...parts: ClassValue[]): string {
  return twMerge(clsx(parts));
}

/* ── Button ───────────────────────────────────────────────────────────── */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

/*
 * Buttons are physical.
 *
 * The previous version was a flat fill that shifted opacity on :active — no
 * weight, no travel, nothing that reads as a press. These sit on a darker
 * shelf and sink 3px into it when you push them. It is a small thing and it
 * is most of the difference between an interface that feels made and one that
 * feels generated.
 */
const BASE =
  "press inline-flex items-center justify-center gap-2 whitespace-nowrap select-none";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "press-primary",
  secondary: "press-secondary",
  ghost:
    "text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-surface-2)] font-medium",
  danger: "press-danger",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "h-10 px-4 text-[14px]",
  md: "h-12 px-6 text-[15px]",
  lg: "h-14 px-8 text-[16px]",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button className={cx(BASE, VARIANTS[variant], SIZES[size], className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <Link className={cx(BASE, VARIANTS[variant], SIZES[size], className)} {...props} />;
}

/* ── Card ─────────────────────────────────────────────────────────────── */

export function Card({
  className,
  interactive,
  lit,
  ...props
}: ComponentProps<"div"> & { interactive?: boolean; lit?: boolean }) {
  return (
    <div
      className={cx("card", lit && "card-lit", interactive && "card-hover", className)}
      {...props}
    />
  );
}

export function CardLink({
  className,
  lit,
  ...props
}: ComponentProps<typeof Link> & { lit?: boolean }) {
  return <Link className={cx("card card-hover block", lit && "card-lit", className)} {...props} />;
}

/* ── Badge ────────────────────────────────────────────────────────────── */

type BadgeTone = "brand" | "neutral" | "success" | "warning" | "danger" | "signal";

const TONES: Record<BadgeTone, string> = {
  brand: "bg-[var(--color-brand-50)] text-[var(--color-brand-700)] ring-[var(--color-brand-200)]",
  neutral: "bg-[var(--color-surface-2)] text-[var(--color-fg-muted)] ring-[var(--color-border)]",
  success: "bg-[var(--color-success-bg)] text-[var(--color-success)] ring-transparent",
  warning: "bg-[var(--color-warning-bg)] text-[var(--color-warning)] ring-transparent",
  danger: "bg-[var(--color-danger-bg)] text-[var(--color-danger)] ring-transparent",
  signal: "bg-[var(--color-signal-bg)] text-[var(--color-signal)] ring-transparent",
};

export function Badge({
  tone = "neutral",
  icon: Icon,
  className,
  children,
}: {
  tone?: BadgeTone;
  icon?: LucideIcon;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-pill)] ring-1 ring-inset",
        "text-[12.5px] font-semibold tracking-[0.04em] uppercase",
        TONES[tone],
        className,
      )}
    >
      {Icon && <Icon className="w-3.5 h-3.5" strokeWidth={2.25} />}
      {children}
    </span>
  );
}

/* ── Section heading ──────────────────────────────────────────────────── */

export function SectionTitle({
  eyebrow,
  title,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("flex items-end justify-between gap-4 mb-5", className)}>
      <div>
        {eyebrow && <div className="eyebrow mb-1.5">{eyebrow}</div>}
        <h2 className="display-3">{title}</h2>
      </div>
      {action}
    </div>
  );
}

/* ── Meter ────────────────────────────────────────────────────────────── */

export function Meter({
  label,
  value,
  hint,
  tone = "brand",
}: {
  label: string;
  value: number;
  hint?: string;
  tone?: "brand" | "signal" | "success";
}) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  const fill =
    tone === "signal"
      ? "bg-[var(--color-signal)]"
      : tone === "success"
        ? "bg-[var(--color-success)]"
        : "grad-brand";
  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <span className="text-[14px] font-medium text-[var(--color-fg-muted)]">{label}</span>
        <span className="text-[15px] font-semibold tabular-nums">{v}</span>
      </div>
      <div className="h-2 rounded-full bg-[var(--color-surface-2)] overflow-hidden">
        <div
          className={cx("h-full rounded-full transition-[width] duration-1000 ease-[var(--ease-out)]", fill)}
          style={{ width: `${v}%` }}
        />
      </div>
      {hint && <p className="mt-2 text-[14px] text-[var(--color-fg-subtle)] leading-snug">{hint}</p>}
    </div>
  );
}

/* ── Stat ─────────────────────────────────────────────────────────────── */

export function Stat({
  label,
  value,
  sub,
  icon: Icon,
  accent,
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  icon?: LucideIcon;
  accent?: boolean;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        {Icon && (
          <span className="grid place-items-center w-7 h-7 rounded-lg bg-[var(--color-brand-50)]">
            <Icon className="w-4 h-4 text-[var(--color-brand-600)]" strokeWidth={2.25} />
          </span>
        )}
        <span className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[var(--color-fg-subtle)]">
          {label}
        </span>
      </div>
      <div
        className={cx(
          "text-[34px] font-semibold tracking-[-0.03em] tabular-nums leading-none",
          accent && "grad-text",
        )}
      >
        {value}
      </div>
      {sub && <div className="mt-1.5 text-[14px] text-[var(--color-fg-muted)]">{sub}</div>}
    </div>
  );
}

/* ── Empty state ──────────────────────────────────────────────────────── */

export function Empty({
  title,
  body,
  icon: Icon,
  action,
}: {
  title: string;
  body: string;
  icon?: LucideIcon;
  action?: ReactNode;
}) {
  return (
    <div className="text-center py-16 px-6">
      {Icon && (
        <span className="inline-grid place-items-center w-14 h-14 rounded-2xl bg-[var(--color-surface-2)] mb-4">
          <Icon className="w-6 h-6 text-[var(--color-fg-subtle)]" strokeWidth={1.75} />
        </span>
      )}
      <h3 className="text-[18px] font-semibold tracking-[-0.02em]">{title}</h3>
      <p className="mt-2 text-[15px] text-[var(--color-fg-muted)] max-w-md mx-auto leading-relaxed">
        {body}
      </p>
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

/* ── Form ─────────────────────────────────────────────────────────────── */

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-[14px] font-medium mb-2">{label}</span>
      {children}
      {hint && <span className="block mt-2 text-[14px] text-[var(--color-fg-subtle)]">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-elevated)] " +
  "px-4 py-3 text-[15.5px] leading-relaxed transition-all duration-200 " +
  "placeholder:text-[var(--color-fg-subtle)] focus:outline-none " +
  "focus:border-[var(--color-brand-400)] focus:shadow-[var(--shadow-ring)]";

/* ── Notice ───────────────────────────────────────────────────────────── */

export function Notice({
  tone = "brand",
  title,
  icon: Icon,
  children,
}: {
  tone?: "brand" | "warning" | "danger" | "signal";
  title?: string;
  icon?: LucideIcon;
  children: ReactNode;
}) {
  const tones = {
    brand: "ring-[var(--color-brand-200)] bg-[var(--color-brand-50)]",
    warning: "ring-transparent bg-[var(--color-warning-bg)]",
    danger: "ring-transparent bg-[var(--color-danger-bg)]",
    signal: "ring-transparent bg-[var(--color-signal-bg)]",
  };
  const iconTone = {
    brand: "text-[var(--color-brand-600)]",
    warning: "text-[var(--color-warning)]",
    danger: "text-[var(--color-danger)]",
    signal: "text-[var(--color-signal)]",
  };
  return (
    <div className={cx("rounded-[var(--radius-card)] ring-1 ring-inset px-5 py-4 flex gap-3", tones[tone])}>
      {Icon && <Icon className={cx("w-5 h-5 shrink-0 mt-0.5", iconTone[tone])} strokeWidth={2} />}
      <div>
        {title && <div className="text-[15px] font-semibold mb-1">{title}</div>}
        <div className="text-[14.5px] text-[var(--color-fg-muted)] leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

/* ── Arrow ────────────────────────────────────────────────────────────── */

export function Arrow({ className }: { className?: string }) {
  return <ArrowRight className={cx("w-4 h-4", className)} strokeWidth={2.25} />;
}
