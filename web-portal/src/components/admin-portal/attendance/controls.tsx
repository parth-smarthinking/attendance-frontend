"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, CalendarDays, Check, ChevronDown, ExternalLink } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/cn";

import { osmUrl, type SortDir } from "./utils";

/* --------------------------- Date range --------------------------- */

export function DateRangeInput({
  from,
  to,
  onChange,
  max,
}: {
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
  max?: string;
}) {
  const input =
    "h-10 w-[132px] min-w-0 max-sm:flex-1 bg-transparent text-sm text-ink focus:outline-none [&::-webkit-calendar-picker-indicator]:opacity-60";
  return (
    <div className="flex h-10 max-w-full items-center gap-2 rounded-[var(--radius-control)] border border-line-strong bg-white px-3 max-sm:w-full max-sm:gap-1.5 max-sm:px-2.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
      <CalendarDays size={16} className="shrink-0 text-subtle" />
      <input
        type="date"
        aria-label="From date"
        value={from}
        max={to || max}
        onChange={(e) => onChange(e.target.value, to && e.target.value > to ? e.target.value : to)}
        className={input}
      />
      <span className="text-subtle">–</span>
      <input
        type="date"
        aria-label="To date"
        value={to}
        min={from}
        max={max}
        onChange={(e) => onChange(from && e.target.value < from ? e.target.value : from, e.target.value)}
        className={input}
      />
    </div>
  );
}

/* --------------------------- Popover base --------------------------- */

function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return { open, setOpen, ref };
}

const triggerClass =
  "inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-[var(--radius-control)] border border-line-strong bg-white px-3 text-sm text-ink hover:bg-porcelain";

/* --------------------------- Multi select --------------------------- */

export function MultiSelect<T extends string>({
  label,
  options,
  value,
  onChange,
  icon,
  align = "left",
  allLabel,
}: {
  label: string;
  options: { value: T; label: ReactNode }[];
  value: T[];
  onChange: (v: T[]) => void;
  icon?: ReactNode;
  align?: "left" | "right";
  /** Text when nothing is selected (defaults to `label`). */
  allLabel?: string;
}) {
  const { open, setOpen, ref } = usePopover();
  const toggle = (v: T) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <div ref={ref} className="relative">
      <button type="button" className={cn(triggerClass, value.length > 0 && "border-primary text-primary")} onClick={() => setOpen(!open)}>
        {icon}
        {value.length === 0 ? allLabel ?? label : `${label} · ${value.length}`}
        <ChevronDown size={15} className="text-subtle" />
      </button>
      {open && (
        <div
          className={cn(
            "absolute z-30 mt-1 max-h-80 min-w-56 overflow-y-auto rounded-[var(--radius-control)] border border-line bg-white p-1 shadow-lg",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          {options.map((o) => {
            const on = value.includes(o.value);
            return (
              <button
                key={o.value}
                type="button"
                onClick={() => toggle(o.value)}
                className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13.5px] text-ink hover:bg-porcelain"
              >
                <span
                  className={cn(
                    "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                    on ? "border-primary bg-primary text-white" : "border-line-strong bg-white",
                  )}
                >
                  {on && <Check size={12} strokeWidth={3} />}
                </span>
                {o.label}
              </button>
            );
          })}
          {value.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="mt-1 w-full border-t border-line px-2.5 pb-1 pt-2 text-left text-[12.5px] font-medium text-primary hover:underline"
            >
              Clear selection
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* --------------------------- Actions menu --------------------------- */

export function ActionsMenu({
  label,
  items,
  disabled,
}: {
  label: ReactNode;
  items: { label: ReactNode; onClick: () => void; danger?: boolean; disabled?: boolean }[];
  disabled?: boolean;
}) {
  const { open, setOpen, ref } = usePopover();
  return (
    <div ref={ref} className="relative">
      <button type="button" disabled={disabled} className={cn(triggerClass, "disabled:opacity-50")} onClick={() => setOpen(!open)}>
        {label}
        <ChevronDown size={15} className="text-subtle" />
      </button>
      {open && (
        <div className="absolute left-0 z-30 mt-1 min-w-52 rounded-[var(--radius-control)] border border-line bg-white p-1 shadow-lg">
          {items.map((it, i) => (
            <button
              key={i}
              type="button"
              disabled={it.disabled}
              onClick={() => {
                it.onClick();
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-left text-[13.5px] hover:bg-porcelain disabled:cursor-not-allowed disabled:opacity-40",
                it.danger ? "text-danger" : "text-ink",
              )}
            >
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* --------------------------- Sortable header --------------------------- */

export function SortTh<K extends string>({
  label,
  sortKey,
  sort,
  onSort,
  className,
}: {
  label: ReactNode;
  sortKey: K;
  sort: { key: K; dir: SortDir };
  onSort: (key: K) => void;
  className?: string;
}) {
  const active = sort.key === sortKey;
  const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th
      className={cn(
        "sticky top-0 whitespace-nowrap border-b border-line bg-[#f8fafd] px-4 py-3 text-[12px] font-semibold uppercase tracking-wide",
        className,
      )}
      aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn("inline-flex items-center gap-1 uppercase hover:text-ink", active ? "text-ink" : "text-muted")}
      >
        {label}
        <Icon size={12} className={active ? "text-primary" : "text-subtle"} />
      </button>
    </th>
  );
}

/** Hook for single-column sort state; clicking the same column flips direction. */
export function useSort<K extends string>(initial: K, dir: SortDir = "desc") {
  const [sort, setSort] = useState<{ key: K; dir: SortDir }>({ key: initial, dir });
  const onSort = (key: K) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));
  return { sort, onSort };
}

/* --------------------------- Map link --------------------------- */

export function MapLink({ lat, lng }: { lat: number; lng: number }) {
  return (
    <a
      href={osmUrl(lat, lng)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 font-mono text-[12.5px] text-primary hover:underline"
      title="Open in OpenStreetMap"
    >
      {lat.toFixed(5)}, {lng.toFixed(5)}
      <ExternalLink size={12} />
    </a>
  );
}

/* --------------------------- Filter chip --------------------------- */

export function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors",
        active ? "border-primary bg-primary-soft text-primary" : "border-line-strong bg-white text-muted hover:text-ink",
      )}
    >
      {active && <Check size={13} strokeWidth={2.5} />}
      {children}
    </button>
  );
}

/** Rows-per-page select in the style of the reference (10 / page). */
export function PageSizeSelect({ value, onChange, options = [10, 20, 50] }: { value: number; onChange: (n: number) => void; options?: number[] }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      aria-label="Rows per page"
      className="h-8 rounded-[6px] border border-line-strong bg-white px-2 text-[13px] text-ink focus:border-primary focus:outline-none"
    >
      {options.map((n) => (
        <option key={n} value={n}>
          {n} / page
        </option>
      ))}
    </select>
  );
}
