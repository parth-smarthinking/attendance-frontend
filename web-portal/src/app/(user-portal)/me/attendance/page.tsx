"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, ListChecks, Loader2 } from "lucide-react";

import { BottomSheet } from "@/components/user-portal/ui";
import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Badge, Card, CardHeader, EmptyState, Table, Td, Th, Tr } from "@/components/shared/ui";
import { STATUS_META, StatusBadge } from "@/components/shared/ui/status";
import { cn } from "@/lib/cn";
import { SelfieImage } from "@/components/admin-portal/SelfieImage";
import { getDay, getMonth, signedUrl } from "@/lib/user-portal/api";
import { refreshStore, todayIst } from "@/lib/user-portal/store";
import { useAsync } from "@/lib/user-portal/use-async";
import { fmtDate, fmtLongDate, fmtMinutes, fmtTime, fmtWeekday } from "@/lib/format";
import type { AttendanceStatus } from "@/lib/types";
import { EmployeeGate } from "@/components/user-portal/EmployeeShell";

const monthFmt = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", month: "long", year: "numeric" });
const shiftMonth = (m: string, by: number) => {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + by, 1));
  return d.toISOString().slice(0, 7);
};

const SUMMARY: { key: keyof ReturnType<typeof emptySummary>; status?: AttendanceStatus; label: string }[] = [
  { key: "present", status: "PRESENT", label: "Present" },
  { key: "late", status: "LATE", label: "Late" },
  { key: "half_day", status: "HALF_DAY", label: "Half day" },
  { key: "absent", status: "ABSENT", label: "Absent" },
  { key: "missed_checkout", status: "MISSED_CHECKOUT", label: "Missed checkout" },
  { key: "week_off", status: "WEEK_OFF", label: "Week off" },
  { key: "holiday", status: "HOLIDAY", label: "Holiday" },
  { key: "on_leave", status: "ON_LEAVE", label: "On leave" },
];
const PUNCH_LABEL: Record<string, { label: string; short: string }> = {
  CHECK_IN: { label: "Check in", short: "IN" },
  CHECK_OUT: { label: "Check out", short: "OUT" },
  BREAK_OUT: { label: "Break start", short: "BRK" },
  BREAK_IN: { label: "Back from break", short: "BACK" },
};
const emptySummary = () => ({ present: 0, late: 0, half_day: 0, absent: 0, missed_checkout: 0, week_off: 0, holiday: 0, on_leave: 0, total_minutes: 0 });

/** M8 — My attendance: month calendar coloured by status, summary counts, day detail (HIS-01…03). */
export default function MyAttendancePage() {
  return (
    <EmployeeGate>
      <MyAttendancePageScreen />
    </EmployeeGate>
  );
}

function MyAttendancePageScreen() {
  const today = todayIst();
  const thisMonth = today.slice(0, 7);
  const params = useSearchParams();
  const linked = params.get("date");
  const [month, setMonth] = useState(linked?.slice(0, 7) ?? thisMonth);
  const [openDate, setOpenDate] = useState<string | null>(linked);
  const { n } = refreshStore.use();
  const { data, loading } = useAsync(() => getMonth(month), [month, n]);

  const [y, mo] = month.split("-").map(Number);
  const firstWeekday = new Date(Date.UTC(y, mo - 1, 1)).getUTCDay();
  const summary = data?.summary ?? emptySummary();
  const days = (data?.days ?? []).filter((d) => d.date <= today).reverse();
  // The API returns recorded days only; the calendar shows every day of the month.
  const statusByDate = new Map((data?.days ?? []).map((d) => [d.date, d.status]));
  const monthDates = Array.from({ length: new Date(Date.UTC(y, mo, 0)).getUTCDate() }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
  const dash = loading && !data;

  return (
    <div>
      <PageHeader
        title="My attendance"
        subtitle="Your month at a glance. Click a day to see its punches."
        actions={
          <div className="flex items-center gap-1 rounded-[var(--radius-control)] border border-line-strong bg-white p-0.5">
            <button type="button" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))} className="flex h-8 w-8 items-center justify-center rounded-[6px] text-muted hover:bg-porcelain">
              <ChevronLeft size={18} />
            </button>
            <span className="min-w-[132px] text-center text-[13.5px] font-semibold">{monthFmt.format(new Date(`${month}-01T00:00:00Z`))}</span>
            <button
              type="button"
              aria-label="Next month"
              disabled={month >= thisMonth}
              onClick={() => setMonth(shiftMonth(month, 1))}
              className="flex h-8 w-8 items-center justify-center rounded-[6px] text-muted hover:bg-porcelain disabled:opacity-30"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        }
      />

      {/* HIS-03 summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-9">
        {SUMMARY.map((s) => (
          <Card key={s.key} className="px-4 py-3">
            <p className="flex items-center gap-2 text-[12.5px] font-medium text-muted">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.status ? STATUS_META[s.status].color : undefined }} />
              {s.label}
            </p>
            <p className="mt-1 text-[24px] font-semibold leading-8 tracking-tight">{dash ? "–" : summary[s.key]}</p>
          </Card>
        ))}
        <Card className="col-span-2 border-primary/20 bg-primary-soft px-4 py-3 sm:col-span-1">
          <p className="text-[12.5px] font-medium text-primary">Total hours</p>
          <p className="mt-1 text-[24px] font-semibold leading-8 tracking-tight text-primary">{dash ? "–" : fmtMinutes(summary.total_minutes)}</p>
        </Card>
      </div>

      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[420px_minmax(0,1fr)]">
        {/* HIS-01 calendar */}
        <Card className="relative">
          <CardHeader title="Calendar" subtitle={monthFmt.format(new Date(`${month}-01T00:00:00Z`))} icon={<CalendarDays size={18} />} />
          <div className="p-4">
            <div className="grid grid-cols-7 text-center text-[11px] font-semibold uppercase tracking-wide text-subtle">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <span key={d} className="py-1">
                  {d}
                </span>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-y-2">
              {Array.from({ length: firstWeekday }, (_, i) => (
                <span key={`b${i}`} />
              ))}
              {monthDates.map((date) => (
                <DayCell
                  key={date}
                  date={date}
                  status={statusByDate.get(date) ?? null}
                  isToday={date === today}
                  future={date > today}
                  onOpen={() => setOpenDate(date)}
                />
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1.5 border-t border-line pt-3">
              {(Object.keys(STATUS_META) as AttendanceStatus[]).map((s) => (
                <span key={s} className="flex items-center gap-1.5 text-[11.5px] text-muted">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_META[s].color }} />
                  {STATUS_META[s].label}
                </span>
              ))}
            </div>
          </div>
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center rounded-[var(--radius-card)] bg-white/60">
              <Loader2 className="animate-spin text-primary" />
            </div>
          )}
        </Card>

        {/* Day list */}
        <Card>
          <CardHeader title="Days" subtitle={`${days.length} day${days.length === 1 ? "" : "s"} recorded`} icon={<ListChecks size={18} />} />
          {days.length === 0 ? (
            <EmptyState title={loading ? "Loading…" : "No attendance this month yet"} />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Date</Th>
                  <Th>Status</Th>
                  <Th>Check in</Th>
                  <Th>Check out</Th>
                  <Th>Worked</Th>
                  <Th>Late</Th>
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <Tr key={d.date} onClick={() => setOpenDate(d.date)}>
                    <Td>
                      <span className="font-medium">{fmtDate(d.date)}</span>
                      <span className="ml-2 text-[12px] text-muted">{fmtWeekday(d.date)}</span>
                    </Td>
                    <Td>
                      <StatusBadge status={d.status} />
                      {d.site && <span className="ml-2 text-[12px] text-muted">{d.site}</span>}
                    </Td>
                    <Td>{fmtTime(d.check_in_at)}</Td>
                    <Td>
                      {d.check_in_at && !d.check_out_at ? <span className="text-muted">Still in</span> : fmtTime(d.check_out_at)}
                      {d.is_auto_checkout && <span className="ml-2 text-[11.5px] text-st-missed">auto</span>}
                    </Td>
                    <Td>{fmtMinutes(d.worked_minutes)}</Td>
                    <Td className={d.status === "LATE" ? "text-[#a86a10]" : "text-muted"}>{d.status === "LATE" && d.late_minutes ? `${d.late_minutes} min` : "–"}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      </div>

      <DaySheet date={openDate} onClose={() => setOpenDate(null)} />
    </div>
  );
}

function DayCell({
  date,
  status,
  isToday,
  future,
  onOpen,
}: {
  date: string;
  status: AttendanceStatus | null;
  isToday: boolean;
  future: boolean;
  onOpen: () => void;
}) {
  const meta = status ? STATUS_META[status] : null;
  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={future}
      aria-label={`${fmtLongDate(date)}${meta ? `, ${meta.label}` : ""}`}
      className="flex flex-col items-center gap-0.5 py-0.5 disabled:cursor-default"
    >
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-full text-[13.5px] font-semibold transition-transform",
          !future && "hover:scale-105",
          future ? "text-line-strong" : meta ? "text-white" : "text-ink",
          isToday && "ring-2 ring-primary ring-offset-2",
        )}
        style={meta ? { background: meta.color } : undefined}
      >
        {Number(date.slice(8))}
      </span>
    </button>
  );
}

/** HIS-02: check-in/out time, site, worked hours, status, late minutes. */
function DaySheet({ date, onClose }: { date: string | null; onClose: () => void }) {
  const { data, loading, error } = useAsync(() => (date ? getDay(date) : Promise.resolve(null)), [date]);
  const noRecord = error && "code" in error && (error as { code: string }).code === "NOT_FOUND";
  return (
    <BottomSheet open={!!date} onClose={onClose} title={date ? fmtLongDate(date) : ""}>
      {error && !loading ? (
        <p className="py-10 text-center text-[13.5px] text-muted">
          {noRecord ? "No attendance was recorded for this day." : error.message}
        </p>
      ) : loading || !data ? (
        <div className="flex justify-center py-10">
          <Loader2 className="animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {data.status ? <StatusBadge status={data.status} /> : <Badge tone="grey">No status yet</Badge>}
            {data.is_auto_checkout && <Badge tone="purple">Auto check-out</Badge>}
            {data.is_manually_edited && <Badge tone="blue">Edited by HR</Badge>}
            {data.worked_on_off_day && <Badge tone="blue">Worked on off day</Badge>}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Stat label="Check in" value={fmtTime(data.check_in_at)} />
            <Stat label="Check out" value={fmtTime(data.check_out_at)} />
            <Stat label="Worked" value={fmtMinutes(data.worked_minutes)} />
            <Stat label="Late" value={data.late_minutes ? `${data.late_minutes} min` : "–"} warn={data.status === "LATE"} />
          </div>

          <div className="divide-y divide-line rounded-[12px] border border-line text-[13.5px]">
            <Line label="Check-in site" value={data.check_in_site?.name ?? "–"} />
            {data.check_out_site && data.check_out_site.id !== data.check_in_site?.id && <Line label="Check-out site" value={data.check_out_site.name} />}
            <Line
              label="Shift"
              value={data.shift ? `${data.shift.name}${data.shift_start_at ? ` · ${fmtTime(data.shift_start_at)} – ${fmtTime(data.shift_end_at)}` : ""}` : "–"}
            />
            {data.break_minutes > 0 && <Line label="Break" value={fmtMinutes(data.break_minutes)} />}
            {data.early_exit_minutes > 0 && <Line label="Left early by" value={`${data.early_exit_minutes} min`} />}
            {data.remarks && <Line label="Remarks" value={data.remarks} />}
          </div>

          {data.punches.length > 0 && (
            <div>
              <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-muted">Punches</p>
              <ul className="space-y-2">
                {data.punches.map((p) => (
                  <li key={p.id} className={cn("flex items-center gap-3 rounded-[12px] border border-line px-3 py-2.5", p.counted === false && "opacity-60")}>
                    {p.selfie_key ? (
                      <SelfieImage storageKey={p.selfie_key} name="you" size={44} sign={signedUrl} className="rounded-full" />
                    ) : (
                      <span className={cn("flex h-11 w-11 items-center justify-center rounded-full text-[11px] font-semibold", p.punch_type === "CHECK_IN" ? "bg-success-soft text-success" : "bg-[#fdeee3] text-st-halfday")}>
                        {PUNCH_LABEL[p.punch_type]?.short ?? "–"}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-semibold">
                        {PUNCH_LABEL[p.punch_type]?.label ?? p.punch_type} · {fmtTime(p.server_time)}
                        {p.counted === false && (
                          <span className="ml-2 rounded-full bg-porcelain px-2 py-0.5 text-[11px] font-medium text-muted" title="A later correction or HR edit replaced this time">
                            Replaced
                          </span>
                        )}
                      </span>
                      <span className="block truncate text-[12px] text-muted">
                        {p.source === "AUTO"
                          ? "Automatic check-out by the system"
                          : p.source === "MANUAL"
                            ? "Added by HR"
                            : p.source === "REGULARIZATION"
                              ? "From your approved correction"
                              : `${p.site?.name ?? "–"}${p.is_offline ? " · sent later (offline)" : ""}`}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </BottomSheet>
  );
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="rounded-[12px] bg-porcelain px-3 py-2.5">
      <p className="text-[11.5px] font-medium uppercase tracking-wide text-subtle">{label}</p>
      <p className={cn("mt-0.5 text-[16px] font-semibold", warn ? "text-[#a86a10]" : "text-ink")}>{value}</p>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2.5">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}
