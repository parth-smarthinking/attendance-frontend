import Link from "next/link";
import { CircleX } from "lucide-react";

import { PersonCell } from "@/components/shared/ui";
import { STATUS_META, StatusBadge } from "@/components/shared/ui/status";
import { fmtDate, fmtTime } from "@/lib/format";
import type { DayRow } from "@/lib/admin-portal/api";
import { useRefData } from "@/lib/admin-portal/ref-data";
import type { AttendanceDay } from "@/lib/types";

import { istMinutes } from "./utils";

const START = 0;
const END = 24 * 60;
const TICKS = [0, 3, 6, 9, 12, 15, 18, 21, 24];
const pct = (min: number) => `${((Math.min(END, Math.max(START, min)) - START) / (END - START)) * 100}%`;
const tickLabel = (h: number) => (h === 0 || h === 24 ? "12 AM" : h === 12 ? "12 PM" : h < 12 ? `${h} AM` : `${h - 12} PM`);

/**
 * Timeline view of attendance days (layout after the "Attendance Timeline" reference):
 * one row per employee-day with a bar from check-in to check-out, coloured by status.
 */
export function DayTimeline({ days, showDate }: { days: DayRow[]; showDate?: boolean }) {
  const { shiftById } = useRefData();
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[880px]">
        {/* Axis header */}
        <div className="grid grid-cols-[260px_140px_1fr] items-end border-b border-line bg-[#f8fafd] px-4 py-3 text-[12px] font-semibold uppercase tracking-wide text-muted">
          <span>Employee</span>
          <span>Status</span>
          <div className="relative h-4">
            {TICKS.map((h) => (
              <span
                key={h}
                className="absolute -translate-x-1/2 whitespace-nowrap text-[11px] font-medium normal-case tracking-normal"
                style={{ left: pct(h * 60) }}
              >
                {tickLabel(h)}
              </span>
            ))}
          </div>
        </div>

        {days.map((d) => {
          const u = d.user;
          const shift = shiftById(d.shiftId);
          const color = STATUS_META[d.status].color;
          const inMin = d.checkInAt ? istMinutes(d.checkInAt) : null;
          let outMin = d.checkOutAt ? istMinutes(d.checkOutAt) : null;
          if (inMin != null && outMin != null && outMin < inMin) outMin = END; // crosses midnight
          const live = inMin != null && outMin == null;
          const [sh, sm] = (shift?.start ?? "00:00").split(":").map(Number);
          const [eh, em] = (shift?.end ?? "00:00").split(":").map(Number);
          const shiftStart = sh * 60 + sm;
          const shiftEnd = eh * 60 + em <= shiftStart ? END : eh * 60 + em;
          return (
            <Link
              key={d.id}
              href={`/attendance/${d.id}`}
              className="grid grid-cols-[260px_140px_1fr] items-center border-b border-line px-4 py-3 transition-colors hover:bg-[#f9fbfe]"
            >
              <PersonCell name={u.fullName} sub={showDate ? `${u.employeeCode} · ${fmtDate(d.date)}` : `${u.employeeCode} · ${shift?.name ?? ""}`} />
              <span>
                <StatusBadge status={d.status} />
              </span>
              <div className="relative h-12">
                {/* grid lines */}
                {TICKS.map((h) => (
                  <span key={h} className="absolute bottom-3 top-3 w-px bg-line" style={{ left: pct(h * 60) }} />
                ))}
                {/* base track */}
                <span className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-line-strong" />
                {/* shift window */}
                {shift && (
                  <span
                    className="absolute top-1/2 h-3 -translate-y-1/2 rounded-full bg-porcelain ring-1 ring-line"
                    style={{ left: pct(shiftStart), width: `calc(${pct(shiftEnd)} - ${pct(shiftStart)})` }}
                    title={`Shift ${shift.start}–${shift.end}`}
                  />
                )}
                {inMin != null ? (
                  <>
                    <span
                      className={`absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full ${live ? "opacity-60" : ""}`}
                      style={{
                        left: pct(inMin),
                        width: `calc(${pct(outMin ?? inMin + 60)} - ${pct(inMin)})`,
                        background: live ? `repeating-linear-gradient(90deg, ${color} 0 6px, transparent 6px 10px)` : color,
                      }}
                    />
                    <Dot min={inMin} color={color} label={fmtTime(d.checkInAt)} />
                    {outMin != null && <Dot min={outMin} color={color} label={fmtTime(d.checkOutAt)} />}
                  </>
                ) : d.status === "ABSENT" ? (
                  <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white text-danger" style={{ left: pct((shiftStart + shiftEnd) / 2) }}>
                    <CircleX size={18} />
                  </span>
                ) : (
                  <span
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white px-2 text-[11.5px] text-muted"
                    style={{ left: "50%" }}
                  >
                    {STATUS_META[d.status].label}
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function Dot({ min, color, label }: { min: number; color: string; label: string }) {
  return (
    <span className="absolute top-1/2 -translate-x-1/2" style={{ left: pct(min) }}>
      <span className="block h-3 w-3 -translate-y-1/2 rounded-full border-2 bg-white" style={{ borderColor: color }} />
      <span className="absolute left-1/2 top-1.5 -translate-x-1/2 whitespace-nowrap rounded-[4px] border border-line bg-white px-1.5 py-px text-[10.5px] font-medium text-ink">
        {label}
      </span>
    </span>
  );
}
