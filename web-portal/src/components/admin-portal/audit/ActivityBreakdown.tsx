"use client";

import { Download } from "lucide-react";

import { Button, Card } from "@/components/shared/ui";
import { cn } from "@/lib/cn";

import { actionTone, TONE_COLOR } from "./audit-meta";

/** Count per action with a thin progress bar; clicking an action filters the log. */
export function ActivityBreakdown({
  counts,
  active,
  onPick,
  onExport,
}: {
  counts: [string, number][];
  active: string;
  onPick: (action: string) => void;
  onExport: () => void;
}) {
  const max = Math.max(1, ...counts.map(([, n]) => n));
  return (
    <Card className="px-5 py-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-[12px] font-semibold uppercase tracking-wide text-muted">Activity breakdown</h3>
        <Button variant="ghost" size="sm" onClick={onExport} className="text-primary">
          <Download size={14} /> Export CSV
        </Button>
      </div>
      {counts.length ? (
        <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {counts.map(([action, n]) => {
            const color = TONE_COLOR[actionTone(action)];
            return (
              <button
                key={action}
                type="button"
                onClick={() => onPick(active === action ? "" : action)}
                className={cn("rounded-[6px] text-left transition-opacity", active && active !== action && "opacity-45")}
              >
                <span className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="flex items-center gap-1.5 font-medium text-ink">
                    <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                    {action}
                  </span>
                  <span className="font-semibold tabular-nums">{n}</span>
                </span>
                <span className="mt-1.5 block h-1.5 rounded-full bg-porcelain">
                  <span className="block h-1.5 rounded-full" style={{ width: `${Math.max(4, (n / max) * 100)}%`, background: color }} />
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-[13px] text-muted">No activity in this time range.</p>
      )}
    </Card>
  );
}
