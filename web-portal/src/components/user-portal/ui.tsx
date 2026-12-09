"use client";

import { X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { cn } from "@/lib/cn";

/** Rounded white card used across the employee pages. */
export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn("rounded-[16px] border border-line bg-white p-4 shadow-[var(--shadow-card)]", className)}>{children}</section>;
}

/** Slide-up sheet for phone layouts. */
export function BottomSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center sm:p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal
        className="max-h-[88vh] w-full max-w-[520px] overflow-auto rounded-t-[20px] bg-white px-5 pb-8 pt-3 shadow-xl sm:rounded-[16px] sm:pb-6"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-strong" />
        <div className="mb-3 flex items-start justify-between gap-3">
          <h3 className="text-[16px] font-semibold">{title}</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-1.5 rounded-md p-1.5 text-muted hover:bg-porcelain">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Current time, re-rendered every `ms`. Client-only pages (the shell waits for hydration). */
export function useNow(ms = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}
