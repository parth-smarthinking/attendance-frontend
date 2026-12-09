"use client";

import { cn } from "@/lib/cn";
import { humanize } from "@/lib/format";
import type { BlockReason } from "@/lib/types";

const SEVERE: BlockReason[] = ["MOCK_LOCATION", "DEVICE_COMPROMISED"];
const WARN: BlockReason[] = ["OUTSIDE_GEOFENCE", "LOW_ACCURACY", "STALE_LOCATION"];
const accent = (r: BlockReason) => (SEVERE.includes(r) ? "bg-danger" : WARN.includes(r) ? "bg-warning" : r === "LOCATION_OFF" || r === "PERMISSION_DENIED" ? "bg-st-missed" : "bg-subtle");

/** W6 summary cards: count of blocked attempts by reason for the selected range. Click toggles the reason filter. */
export function ReasonSummary({
  counts,
  selected,
  onToggle,
  total,
}: {
  counts: { reason: BlockReason; count: number }[];
  selected: BlockReason[];
  onToggle: (r: BlockReason) => void;
  total: number;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {counts.map(({ reason, count }) => {
        const on = selected.includes(reason);
        const share = total ? Math.round((count / total) * 100) : 0;
        return (
          <button
            key={reason}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(reason)}
            className={cn(
              "relative overflow-hidden rounded-[var(--radius-card)] border bg-surface px-4 py-3 text-left shadow-[var(--shadow-card)] transition-all",
              on ? "border-primary ring-2 ring-primary/15" : "border-line hover:border-line-strong",
            )}
          >
            <span className={cn("absolute inset-y-0 left-0 w-1", accent(reason))} />
            <span className="block truncate text-[12.5px] font-medium text-muted">{humanize(reason)}</span>
            <span className="mt-1 flex items-baseline gap-2">
              <span className="text-[22px] font-semibold leading-7 tracking-tight text-ink">{count}</span>
              <span className="text-[12px] text-subtle">{share}%</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
