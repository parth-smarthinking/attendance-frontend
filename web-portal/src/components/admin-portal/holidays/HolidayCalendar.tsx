"use client";

import { cn } from "@/lib/cn";
import { WEEKDAYS } from "@/lib/format";
import { siteById } from "@/lib/mock-data";
import type { Holiday } from "@/lib/types";

import { monthGrid } from "./calendar-utils";

/** Month grid with holidays as chips on their day. Click a day to add, a chip to edit. */
export function HolidayCalendar({
  year,
  month,
  today,
  holidays,
  onDayClick,
  onHolidayClick,
}: {
  year: number;
  month: number;
  today: string;
  holidays: Holiday[];
  onDayClick: (date: string) => void;
  onHolidayClick: (h: Holiday) => void;
}) {
  const cells = monthGrid(year, month);
  const byDate = new Map<string, Holiday[]>();
  holidays.forEach((h) => byDate.set(h.date, [...(byDate.get(h.date) ?? []), h]));

  return (
    <div>
      <div className="grid grid-cols-7 border-b border-line bg-[#f8fafd]">
        {WEEKDAYS.map((d) => (
          <div key={d} className="px-2 py-2.5 text-center text-[12px] font-semibold uppercase tracking-wide text-muted">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map((c, i) => {
          const list = byDate.get(c.date) ?? [];
          const isToday = c.date === today;
          return (
            <div
              key={c.date}
              role="button"
              tabIndex={0}
              onClick={() => onDayClick(c.date)}
              onKeyDown={(e) => e.key === "Enter" && onDayClick(c.date)}
              className={cn(
                "group min-h-[104px] cursor-pointer border-b border-line p-1.5 text-left transition-colors hover:bg-[#f9fbfe]",
                i % 7 !== 6 && "border-r",
                !c.inMonth && "bg-porcelain/60",
                i >= 35 && "border-b-0",
              )}
            >
              <div className="flex justify-end">
                <span
                  className={cn(
                    "flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[12.5px]",
                    isToday ? "bg-primary font-semibold text-white" : c.inMonth ? "text-ink" : "text-subtle",
                  )}
                >
                  {c.day}
                </span>
              </div>
              <div className="mt-1 space-y-1">
                {list.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    title={`${h.name} · ${h.siteId ? siteById(h.siteId)?.name : "All sites"}${h.isOptional ? " · Optional" : ""}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onHolidayClick(h);
                    }}
                    className={cn(
                      "block w-full truncate rounded-[4px] border-l-[3px] px-1.5 py-0.5 text-left text-[11.5px] font-medium",
                      h.isOptional ? "border-warning bg-warning-soft text-[#a86a10]" : "border-primary bg-primary-soft text-primary",
                      !c.inMonth && "opacity-60",
                    )}
                  >
                    {h.name}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
