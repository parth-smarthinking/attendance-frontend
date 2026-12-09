"use client";

import { ArrowRight } from "lucide-react";

import type { AuditLog } from "@/lib/types";

import { changedKeys, fmtValue } from "./audit-meta";

/** Before/after diff: old value struck through in red, new value in green. */
export function AuditDiff({ log }: { log: AuditLog }) {
  const keys = changedKeys(log);
  if (!keys.length) {
    return <p className="text-[13px] text-muted">No field changes recorded for this action.</p>;
  }
  const label = !log.before ? "Created with" : !log.after ? "Deleted values" : "Changed fields";
  return (
    <div>
      <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-muted">{label}</p>
      <div className="overflow-hidden rounded-[var(--radius-control)] border border-line bg-white">
        {keys.map((k) => {
          const hasBefore = !!log.before && k in log.before;
          const hasAfter = !!log.after && k in log.after;
          return (
            <div key={k} className="grid grid-cols-[180px_1fr] items-center gap-4 border-b border-line px-3 py-2 font-mono text-[12.5px] last:border-b-0">
              <span className="text-muted">{k}</span>
              <span className="flex flex-wrap items-center gap-2">
                {hasBefore && (
                  <span className="rounded bg-danger-soft px-1.5 py-0.5 text-[#b3343e] line-through decoration-[#b3343e]/70">
                    {fmtValue(log.before![k])}
                  </span>
                )}
                {hasBefore && hasAfter && <ArrowRight size={13} className="text-subtle" />}
                {hasAfter && <span className="rounded bg-success-soft px-1.5 py-0.5 text-[#0f7a58]">{fmtValue(log.after![k])}</span>}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
