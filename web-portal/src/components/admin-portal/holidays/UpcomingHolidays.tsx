"use client";

import { CalendarHeart } from "lucide-react";

import { Badge, Card, EmptyState } from "@/components/shared/ui";
import { fmtDate, fmtWeekday } from "@/lib/format";
import { siteById } from "@/lib/mock-data";
import type { Holiday } from "@/lib/types";

/** "Upcoming holidays" side card list. */
export function UpcomingHolidays({ holidays, today, onSelect }: { holidays: Holiday[]; today: string; onSelect: (h: Holiday) => void }) {
  const upcoming = holidays
    .filter((h) => h.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 6);
  return (
    <Card>
      <div className="border-b border-line px-5 py-4">
        <h3 className="text-[15px] font-semibold text-ink">Upcoming holidays</h3>
        <p className="mt-0.5 text-[13px] text-muted">Next {upcoming.length || ""} scheduled days off</p>
      </div>
      <div className="space-y-2.5 p-3">
        {upcoming.length === 0 ? (
          <EmptyState icon={<CalendarHeart size={28} />} title="No upcoming holidays" />
        ) : (
          upcoming.map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => onSelect(h)}
              className="block w-full rounded-[var(--radius-control)] border border-line px-4 py-3 text-left transition-colors hover:border-primary/40 hover:bg-[#f9fbfe]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[12.5px] text-muted">
                  <span className={h.isOptional ? "h-2 w-2 rounded-full bg-warning" : "h-2 w-2 rounded-full bg-success"} />
                  {fmtDate(h.date)} · {fmtWeekday(h.date)}
                </span>
                <Badge tone={h.isOptional ? "amber" : "blue"}>{h.isOptional ? "Optional" : "Full day"}</Badge>
              </div>
              <p className="mt-1.5 text-[14.5px] font-medium text-ink">{h.name}</p>
              <p className="mt-0.5 text-[12px] text-subtle">{h.siteId ? siteById(h.siteId)?.name : "All sites"}</p>
            </button>
          ))
        )}
      </div>
    </Card>
  );
}
