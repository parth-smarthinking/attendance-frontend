"use client";

import { Moon, Pencil } from "lucide-react";

import { fmtMinutes, WEEKDAYS } from "@/lib/format";


import type { ShiftRow } from "./ShiftFormModal";
import { fmtClock, shiftColor, shiftLengthMin } from "./shift-utils";

/** Weekly schedule grid: one row per shift, Sun..Sat columns, coloured blocks on working days. */
export function ShiftWeekGrid({ shifts, onEdit }: { shifts: ShiftRow[]; onEdit: (s: ShiftRow) => void }) {
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[960px]">
        <div className="grid grid-cols-[200px_repeat(7,minmax(0,1fr))] border-b border-line bg-[#f8fafd] text-[12px] font-semibold uppercase tracking-wide text-muted">
          <div className="px-4 py-3">Shift</div>
          {WEEKDAYS.map((d) => (
            <div key={d} className="border-l border-line px-3 py-3 text-center">
              {d}
            </div>
          ))}
        </div>
        {shifts.map((s, i) => {
          const color = shiftColor(s, i);
          const len = shiftLengthMin(s.start, s.end);
          return (
            <div key={s.id} className="grid grid-cols-[200px_repeat(7,minmax(0,1fr))] border-b border-line last:border-b-0">
              <div className="flex items-center gap-3 px-4 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold text-white" style={{ background: color }}>
                  {s.name.slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => onEdit(s)} className="group flex items-center gap-1.5 text-left">
                    <span className="truncate text-[14px] font-medium text-ink group-hover:text-primary">{s.name}</span>
                    <Pencil size={12} className="text-subtle opacity-0 group-hover:opacity-100" />
                  </button>
                  <p className="text-[12px] text-muted">
                    {fmtMinutes(len)} · {s.users} users{!s.isActive && " · Inactive"}
                  </p>
                </div>
              </div>
              {WEEKDAYS.map((d, day) => (
                <div key={d} className="border-l border-line p-1.5">
                  {s.weekOffDays.includes(day) ? (
                    <div className="flex h-full min-h-[64px] items-center justify-center text-[11.5px] text-subtle">Week off</div>
                  ) : (
                    <div
                      className="h-full min-h-[64px] rounded-[6px] border-l-[3px] px-2.5 py-2"
                      style={{ borderColor: color, background: `${color}14`, opacity: s.isActive ? 1 : 0.7 }}
                    >
                      <p className="flex items-center gap-1 text-[12.5px] font-semibold" style={{ color }}>
                        {fmtClock(s.start)} – {fmtClock(s.end)}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-[11.5px] text-muted">
                        {s.isNightShift && <Moon size={11} className="text-navy" aria-label="Night shift" />}
                        {s.isNightShift ? "Night · " : ""}
                        {s.graceMin} min grace
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
