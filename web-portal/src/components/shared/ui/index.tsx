"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/cn";
import { initials } from "@/lib/format";

/* ----------------------------- Button ----------------------------- */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "success";
type ButtonSize = "sm" | "md" | "lg";

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-[var(--radius-control)] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap";
const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-primary text-white hover:bg-primary-hover shadow-sm",
  secondary: "border border-line-strong bg-white text-ink hover:bg-porcelain",
  ghost: "text-muted hover:bg-porcelain hover:text-ink",
  danger: "bg-danger text-white hover:bg-danger/90",
  success: "bg-success text-white hover:bg-success/90",
};
const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-10 px-4 text-sm",
  lg: "h-11 px-5 text-[15px]",
};

export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string) {
  return cn(buttonBase, buttonVariants[variant], buttonSizes[size], className);
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button type="button" className={buttonClass(variant, size, className)} {...props} />;
}

export function LinkButton({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
}: {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={buttonClass(variant, size, className)}>
      {children}
    </Link>
  );
}

export function IconButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] text-muted hover:bg-porcelain hover:text-ink",
        className,
      )}
      {...props}
    />
  );
}

/* ------------------------------ Card ------------------------------ */

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-[var(--radius-card)] border border-line bg-surface shadow-[var(--shadow-card)]", className)}>
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  icon,
  actions,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-4 sm:gap-4 sm:px-5", className)}>
      <div className="flex items-start gap-3">
        {icon && <div className="mt-0.5 text-subtle">{icon}</div>}
        <div>
          <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* ----------------------------- Badge ----------------------------- */

export type Tone = "green" | "amber" | "orange" | "red" | "purple" | "grey" | "blue" | "navy";

const toneClasses: Record<Tone, string> = {
  green: "bg-success-soft text-[#0f7a58]",
  amber: "bg-warning-soft text-[#a86a10]",
  orange: "bg-[#fdeee3] text-[#b5561a]",
  red: "bg-danger-soft text-[#b3343e]",
  purple: "bg-[#efeafb] text-[#5b3fb5]",
  grey: "bg-[#eef1f5] text-[#5f6b7e]",
  blue: "bg-primary-soft text-primary",
  navy: "bg-navy text-white",
};
const dotClasses: Record<Tone, string> = {
  green: "bg-success",
  amber: "bg-warning",
  orange: "bg-st-halfday",
  red: "bg-danger",
  purple: "bg-st-missed",
  grey: "bg-subtle",
  blue: "bg-primary",
  navy: "bg-white",
};

export function Badge({
  tone = "grey",
  dot,
  className,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-medium",
        toneClasses[tone],
        className,
      )}
    >
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", dotClasses[tone])} />}
      {children}
    </span>
  );
}

/* ----------------------------- Avatar ----------------------------- */

const AVATAR_COLORS = ["#2864c5", "#16a477", "#7c5cd6", "#e9a23b", "#d94b55", "#173b75", "#0e8fa3", "#ea7a2e"];

export function Avatar({ name, size = 36, className }: { name: string; size?: number; className?: string }) {
  const color = AVATAR_COLORS[name.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length];
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white", className)}
      style={{ width: size, height: size, background: color, fontSize: Math.round(size * 0.36) }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

export function PersonCell({ name, sub, href, size = 34 }: { name: string; sub?: ReactNode; href?: string; size?: number }) {
  const body = (
    <span className="flex items-center gap-3">
      <Avatar name={name} size={size} />
      <span className="min-w-0">
        <span className={cn("block truncate font-medium text-ink", href && "group-hover:text-primary")}>{name}</span>
        {sub && <span className="block truncate text-[12px] text-muted">{sub}</span>}
      </span>
    </span>
  );
  return href ? (
    <Link href={href} className="group">
      {body}
    </Link>
  ) : (
    body
  );
}

/* --------------------------- Form fields --------------------------- */

const controlBase =
  "w-full rounded-[var(--radius-control)] border border-line-strong bg-white px-3 text-sm text-ink placeholder:text-subtle focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:bg-porcelain disabled:text-muted";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(controlBase, "h-10", className)} {...props} />;
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(controlBase, "h-10 appearance-none bg-[length:16px] bg-[right_10px_center] bg-no-repeat pr-9", selectArrow, className)} {...props}>
      {children}
    </select>
  );
}
const selectArrow =
  "bg-[url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238a94a6' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")]";

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(controlBase, "min-h-[84px] py-2", className)} {...props} />;
}

export function Field({
  label,
  required,
  hint,
  error,
  className,
  children,
}: {
  label: ReactNode;
  required?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[13px] font-medium text-ink">
        {label}
        {required && <span className="ml-0.5 text-danger">*</span>}
      </span>
      {children}
      {error ? (
        <span className="mt-1 block text-[12px] text-danger">{error}</span>
      ) : (
        hint && <span className="mt-1 block text-[12px] text-muted">{hint}</span>
      )}
    </label>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2.5 text-sm text-ink"
    >
      <span className={cn("relative h-5 w-9 rounded-full transition-colors", checked ? "bg-primary" : "bg-line-strong")}>
        <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", checked ? "left-[18px]" : "left-0.5")} />
      </span>
      {label}
    </button>
  );
}

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-line-strong accent-[#2864c5]"
      />
      {label}
    </label>
  );
}

/* ------------------------------ Tabs ------------------------------ */

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: { value: T; label: ReactNode; count?: number }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    // Below lg the row scrolls sideways when the tabs don't fit, instead of running off the screen.
    <div
      className={cn(
        "flex min-w-0 max-w-full gap-6 border-b border-line max-lg:overflow-x-auto max-lg:overflow-y-hidden max-lg:[scrollbar-width:none] max-sm:gap-4",
        className,
      )}
    >
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          onClick={(e) => {
            e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
            onChange(t.value);
          }}
          className={cn(
            "-mb-px flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 pb-2.5 pt-1 text-sm font-medium transition-colors",
            value === t.value ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink",
          )}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={cn("rounded-full px-1.5 text-[11px]", value === t.value ? "bg-primary-soft" : "bg-porcelain")}>{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

/** Pill-style segmented control (e.g. Today / 7 days / 30 days). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex rounded-[var(--radius-control)] border border-line-strong bg-white p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            "flex h-8 items-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium transition-colors",
            value === o.value ? "bg-primary text-white" : "text-muted hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------ Modal ------------------------------ */

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  width = 520,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-2 sm:p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal
        className="max-h-[90vh] w-full overflow-auto rounded-[var(--radius-card)] bg-white shadow-xl"
        style={{ maxWidth: width }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-line px-4 py-4 sm:px-5">
          <div>
            <h3 className="text-[16px] font-semibold">{title}</h3>
            {subtitle && <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>}
          </div>
          <IconButton onClick={onClose} aria-label="Close" className="-mr-2 -mt-1">
            <X size={18} />
          </IconButton>
        </div>
        <div className="px-4 py-4 sm:px-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-4 py-3 sm:px-5">{footer}</div>}
      </div>
    </div>
  );
}

/* ------------------------------ Table ------------------------------ */

export function Table({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="w-full border-collapse text-left text-[13.5px]">{children}</table>
    </div>
  );
}

export function Th({ className, children, sortable }: { className?: string; children?: ReactNode; sortable?: boolean }) {
  return (
    <th
      className={cn(
        "sticky top-0 whitespace-nowrap border-b border-line bg-[#f8fafd] px-4 py-3 text-[12px] font-semibold uppercase tracking-wide text-muted",
        sortable && "cursor-pointer hover:text-ink",
        className,
      )}
    >
      {children}
      {sortable && <span className="ml-1 text-subtle">↕</span>}
    </th>
  );
}

export function Td({ className, children, colSpan }: { className?: string; children?: ReactNode; colSpan?: number }) {
  return (
    <td colSpan={colSpan} className={cn("whitespace-nowrap border-b border-line px-4 py-3 align-middle text-ink", className)}>
      {children}
    </td>
  );
}

export function Tr({ className, children, onClick }: { className?: string; children: ReactNode; onClick?: () => void }) {
  return (
    <tr onClick={onClick} className={cn("transition-colors hover:bg-[#f9fbfe]", onClick && "cursor-pointer", className)}>
      {children}
    </tr>
  );
}

export function Pagination({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (p: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[13px] text-muted">
      <span>
        Showing <span className="font-medium text-ink">{from}–{to}</span> of <span className="font-medium text-ink">{total}</span>
      </span>
      <div className="flex items-center gap-1">
        <IconButton disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page" className="h-8 w-8 disabled:opacity-40">
          <ChevronLeft size={16} />
        </IconButton>
        {nums.map((n, i) => (
          <span key={n} className="flex items-center">
            {i > 0 && n - nums[i - 1] > 1 && <span className="px-1">…</span>}
            <button
              type="button"
              onClick={() => onPage(n)}
              className={cn(
                "h-8 min-w-8 rounded-[6px] px-2 font-medium",
                n === page ? "border border-primary bg-primary-soft text-primary" : "hover:bg-porcelain",
              )}
            >
              {n}
            </button>
          </span>
        ))}
        <IconButton disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page" className="h-8 w-8 disabled:opacity-40">
          <ChevronRight size={16} />
        </IconButton>
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, text }: { icon?: ReactNode; title: string; text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {icon && <div className="mb-3 text-subtle">{icon}</div>}
      <p className="font-medium text-ink">{title}</p>
      {text && <p className="mt-1 text-[13px] text-muted">{text}</p>}
    </div>
  );
}

/* --------------------------- Stat / KPI --------------------------- */

export function KpiCard({
  label,
  value,
  sub,
  icon,
  tone = "blue",
  active,
  onClick,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon: ReactNode;
  tone?: Tone;
  active?: boolean;
  onClick?: () => void;
}) {
  const iconTone: Record<Tone, string> = {
    green: "bg-success-soft text-success",
    amber: "bg-warning-soft text-warning",
    orange: "bg-[#fdeee3] text-st-halfday",
    red: "bg-danger-soft text-danger",
    purple: "bg-[#efeafb] text-st-missed",
    grey: "bg-[#eef1f5] text-muted",
    blue: "bg-primary-soft text-primary",
    navy: "bg-navy text-white",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full flex-col rounded-[var(--radius-card)] border bg-surface p-4 text-left shadow-[var(--shadow-card)] transition-all",
        active ? "border-primary ring-2 ring-primary/15" : "border-line hover:border-line-strong",
        !onClick && "cursor-default",
      )}
    >
      <div className="flex items-start justify-between">
        <span className="text-[13px] font-medium text-muted">{label}</span>
        <span className={cn("flex h-9 w-9 items-center justify-center rounded-full", iconTone[tone])}>{icon}</span>
      </div>
      <span className="mt-1 text-[26px] font-semibold leading-8 tracking-tight text-ink">{value}</span>
      {sub && <span className="mt-1 text-[12px] text-muted">{sub}</span>}
    </button>
  );
}

/* ------------------------------ Misc ------------------------------ */

export function SearchInput({
  value,
  onChange,
  placeholder = "Search…",
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="pl-9" />
    </div>
  );
}

export function FilterBar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-wrap items-center gap-3 border-b border-line px-4 py-3", className)}>{children}</div>;
}

export function KeyValue({ label, value, className }: { label: ReactNode; value: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-4 py-2.5 text-[13.5px]", className)}>
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium text-ink">{value}</span>
    </div>
  );
}
