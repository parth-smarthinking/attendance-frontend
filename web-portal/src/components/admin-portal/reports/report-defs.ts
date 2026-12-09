/**
 * W15 report definitions. Each builder turns mock data into rows with EXACTLY the BRD W15 columns.
 * Replace the builders with GET /reports/<type> (BRD 7.7) once the API exists.
 */
import {
  AlarmClock,
  CalendarDays,
  ClipboardList,
  Fingerprint,
  ShieldAlert,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { STATUS_META } from "@/components/shared/ui/status";
import { fmtDate, fmtDateTime, fmtTime, humanize } from "@/lib/format";
import {
  attendanceDays,
  blockedAttempts,
  deptById,
  deviceById,
  holidays,
  punches,
  shiftById,
  siteById,
  TODAY,
  userById,
  users,
} from "@/lib/mock-data";
import type { AttendanceDay, AttendanceStatus, User } from "@/lib/types";

export type ReportType = "daily" | "muster" | "late" | "blocked" | "punch_audit" | "payroll";
export type FilterKey = "date" | "month" | "range" | "site" | "dept" | "reason" | "user";

export interface ReportFilters {
  date: string;
  month: string;
  from: string;
  to: string;
  siteId: string;
  deptId: string;
  reason: string;
  userId: string;
}

export type Cell = string | number;

export interface ReportResult {
  columns: string[];
  rows: Cell[][];
  /** Column indexes that hold a muster status letter. */
  letterColumns?: number[];
  /** Column index that holds an attendance status label. */
  statusColumn?: number;
}

export interface ReportDef {
  type: ReportType;
  title: string;
  description: string;
  icon: LucideIcon;
  filters: FilterKey[];
}

export const REPORTS: ReportDef[] = [
  { type: "daily", title: "Daily attendance", description: "Every employee's in/out, site, worked hours and status for one day", icon: CalendarDays, filters: ["date", "site", "dept"] },
  { type: "muster", title: "Monthly muster", description: "Employee x day grid of status letters with monthly totals", icon: ClipboardList, filters: ["month", "site", "dept"] },
  { type: "late", title: "Late comers", description: "Late days, total and average late minutes per employee", icon: AlarmClock, filters: ["range", "site", "dept"] },
  { type: "blocked", title: "Blocked attempts", description: "Rejected punches with reason, location, accuracy and device", icon: ShieldAlert, filters: ["range", "reason"] },
  { type: "punch_audit", title: "Punch audit", description: "Raw punches with GPS, device time and review status", icon: Fingerprint, filters: ["range", "user"] },
  { type: "payroll", title: "Payroll summary", description: "Payable days, hours and late count per employee for a month", icon: Wallet, filters: ["month", "site", "dept"] },
];

export const reportDef = (type: ReportType) => REPORTS.find((r) => r.type === type)!;

/** Business dates that have attendance data in the demo (14 days). */
export const DATA_DATES = [...new Set(attendanceDays.map((d) => d.date))].sort();
export const DATA_MONTHS = [...new Set(DATA_DATES.map((d) => d.slice(0, 7)))].sort().reverse();

export const DEFAULT_FILTERS: ReportFilters = {
  date: TODAY,
  month: TODAY.slice(0, 7),
  from: DATA_DATES[0],
  to: TODAY,
  siteId: "",
  deptId: "",
  reason: "",
  userId: "",
};

export const EXPORT_QUEUE_THRESHOLD = 5000;

/* ----------------------------- helpers ----------------------------- */

const MONTH_FMT = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", month: "long", year: "numeric" });
export const fmtMonth = (ym: string) => MONTH_FMT.format(new Date(`${ym}-01T00:00:00Z`));
const daysInMonth = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
};
/** IST business date of an ISO timestamp. */
const istDate = (iso: string) => new Date(Date.parse(iso) + 330 * 60000).toISOString().slice(0, 10);
const shortDate = (ymd: string) => fmtDate(ymd).slice(0, 6);
const hours = (min: number) => (min / 60).toFixed(2);
const coord = (n: number | null | undefined) => (n == null ? "–" : n.toFixed(5));
const num = (n: number | null | undefined) => (n == null ? "–" : Math.round(n));
const deptName = (u: User) => deptById(u.departmentId)?.name ?? "–";

function inScope(u: User | undefined, f: ReportFilters): u is User {
  return !!u && (!f.siteId || u.siteIds.includes(f.siteId)) && (!f.deptId || u.departmentId === f.deptId);
}

const isLate = (d: AttendanceDay) => !!d.checkInAt && d.lateMinutes > (shiftById(d.shiftId)?.graceMin ?? 10);

function groupByUser(days: AttendanceDay[]) {
  const map = new Map<string, AttendanceDay[]>();
  for (const d of days) map.set(d.userId, [...(map.get(d.userId) ?? []), d]);
  return [...map.entries()]
    .map(([userId, ds]) => ({ user: userById(userId)!, days: ds }))
    .sort((a, b) => a.user.employeeCode.localeCompare(b.user.employeeCode));
}

const countOf = (ds: AttendanceDay[], s: AttendanceStatus) => ds.filter((d) => d.status === s).length;

/** Week-offs and holidays in a whole month for the user's shift/site (used for "Working days"). */
function workingDays(u: User, ym: string) {
  const total = daysInMonth(ym);
  const shift = shiftById(u.shiftId);
  let off = 0;
  for (let day = 1; day <= total; day++) {
    const date = `${ym}-${String(day).padStart(2, "0")}`;
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    const isHoliday = holidays.some((h) => h.date === date && !h.isOptional && (!h.siteId || h.siteId === u.primarySiteId));
    if (isHoliday || shift?.weekOffDays.includes(weekday)) off++;
  }
  return total - off;
}

/* ----------------------------- builders ----------------------------- */

function daily(f: ReportFilters): ReportResult {
  const rows = attendanceDays
    .filter((d) => d.date === f.date && inScope(userById(d.userId), f))
    .map((d) => {
      const u = userById(d.userId)!;
      const remarks = [d.isAutoCheckout && "Auto check-out", d.isManuallyEdited && "Manually edited", d.workedOnOffDay && "Worked on off day"]
        .filter(Boolean)
        .join("; ");
      return {
        code: u.employeeCode,
        cells: [
          fmtDate(d.date),
          u.employeeCode,
          u.fullName,
          deptName(u),
          shiftById(d.shiftId)?.name ?? "–",
          fmtTime(d.checkInAt),
          siteById(d.checkInSiteId)?.name ?? "–",
          fmtTime(d.checkOutAt),
          siteById(d.checkOutSiteId)?.name ?? "–",
          d.workedMinutes ? hours(d.workedMinutes) : "–",
          d.checkInAt ? d.lateMinutes : "–",
          d.checkOutAt ? d.earlyExitMinutes : "–",
          STATUS_META[d.status].label,
          remarks || "–",
        ] as Cell[],
      };
    })
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((r) => r.cells);
  return {
    columns: ["Date", "Emp code", "Name", "Department", "Shift", "In time", "In site", "Out time", "Out site", "Worked hrs", "Late min", "Early exit min", "Status", "Remarks"],
    rows,
    statusColumn: 12,
  };
}

function muster(f: ReportFilters): ReportResult {
  const total = daysInMonth(f.month);
  const dayCols = Array.from({ length: total }, (_, i) => String(i + 1));
  const days = attendanceDays.filter((d) => d.date.startsWith(f.month) && inScope(userById(d.userId), f));
  const rows = groupByUser(days).map(({ user, days: ds }) => {
    const byDay = new Map(ds.map((d) => [Number(d.date.slice(8)), d]));
    return [
      user.employeeCode,
      user.fullName,
      deptName(user),
      ...dayCols.map((_, i) => {
        const d = byDay.get(i + 1);
        return d ? STATUS_META[d.status].letter : "–";
      }),
      countOf(ds, "PRESENT"),
      countOf(ds, "LATE"),
      countOf(ds, "HALF_DAY"),
      countOf(ds, "ABSENT"),
      countOf(ds, "WEEK_OFF"),
      countOf(ds, "HOLIDAY"),
      hours(ds.reduce((s, d) => s + d.workedMinutes, 0)),
    ];
  });
  return {
    columns: ["Emp code", "Name", "Department", ...dayCols, "Present", "Late", "Half day", "Absent", "Week off", "Holiday", "Total hours"],
    rows,
    letterColumns: dayCols.map((_, i) => i + 3),
  };
}

function late(f: ReportFilters): ReportResult {
  const days = attendanceDays.filter((d) => d.date >= f.from && d.date <= f.to && isLate(d) && inScope(userById(d.userId), f));
  const rows = groupByUser(days)
    .map(({ user, days: ds }) => {
      const totalLate = ds.reduce((s, d) => s + d.lateMinutes, 0);
      return [
        user.employeeCode,
        user.fullName,
        deptName(user),
        ds.length,
        totalLate,
        Math.round(totalLate / ds.length),
        ds.map((d) => shortDate(d.date)).join(", "),
      ] as Cell[];
    })
    .sort((a, b) => Number(b[3]) - Number(a[3]) || Number(b[4]) - Number(a[4]));
  return {
    columns: ["Emp code", "Name", "Department", "Late days count", "Total late min", "Average late min", "Dates"],
    rows,
  };
}

function blocked(f: ReportFilters): ReportResult {
  const rows = blockedAttempts
    .filter((b) => {
      const date = istDate(b.serverTime);
      return date >= f.from && date <= f.to && (!f.reason || b.reason === f.reason);
    })
    .sort((a, b) => (a.serverTime < b.serverTime ? 1 : -1))
    .map((b) => {
      const u = userById(b.userId)!;
      return [
        fmtDateTime(b.serverTime),
        u.employeeCode,
        u.fullName,
        humanize(b.attemptType),
        humanize(b.reason),
        siteById(b.nearestSiteId)?.name ?? "–",
        num(b.distanceFromSiteM),
        num(b.accuracyM),
        coord(b.location?.lat),
        coord(b.location?.lng),
        b.deviceModel,
        humanize(b.source),
      ];
    });
  return {
    columns: ["Time", "Emp code", "Name", "Attempt", "Reason", "Nearest site", "Distance m", "Accuracy m", "Lat", "Lng", "Device", "Source"],
    rows,
  };
}

function punchAudit(f: ReportFilters): ReportResult {
  const rows = punches
    .filter((p) => {
      const date = istDate(p.serverTime);
      return date >= f.from && date <= f.to && (!f.userId || p.userId === f.userId);
    })
    .sort((a, b) => (a.serverTime < b.serverTime ? 1 : -1))
    .map((p) => {
      const u = userById(p.userId)!;
      return [
        fmtDateTime(p.serverTime),
        u.employeeCode,
        u.fullName,
        humanize(p.type),
        humanize(p.source),
        siteById(p.siteId)?.name ?? "–",
        coord(p.location?.lat),
        coord(p.location?.lng),
        num(p.accuracyM),
        num(p.distanceFromSiteM),
        deviceById(p.deviceId)?.model ?? "–",
        fmtTime(p.deviceTime),
        p.timeMismatch ? "Yes" : "No",
        p.review === "NONE" ? "Not reviewed" : humanize(p.review),
      ];
    });
  return {
    columns: ["Time", "Emp code", "Name", "Type", "Source", "Site", "Lat", "Lng", "Accuracy m", "Distance m", "Device model", "Device time", "Mismatch", "Review status"],
    rows,
  };
}

/** Payable days = Present + Late + (Half day x 0.5) + Week off + Holiday + Missed checkout. */
export function payableDays(ds: AttendanceDay[]) {
  return (
    countOf(ds, "PRESENT") +
    countOf(ds, "LATE") +
    countOf(ds, "HALF_DAY") * 0.5 +
    countOf(ds, "WEEK_OFF") +
    countOf(ds, "HOLIDAY") +
    countOf(ds, "MISSED_CHECKOUT")
  );
}

function payroll(f: ReportFilters): ReportResult {
  const days = attendanceDays.filter((d) => d.date.startsWith(f.month) && inScope(userById(d.userId), f));
  const rows = groupByUser(days).map(({ user, days: ds }) => [
    user.employeeCode,
    user.fullName,
    deptName(user),
    daysInMonth(f.month),
    workingDays(user, f.month),
    countOf(ds, "PRESENT"),
    countOf(ds, "LATE"),
    countOf(ds, "HALF_DAY"),
    countOf(ds, "ABSENT"),
    countOf(ds, "WEEK_OFF"),
    countOf(ds, "HOLIDAY"),
    payableDays(ds),
    hours(ds.reduce((s, d) => s + d.workedMinutes, 0)),
    ds.filter(isLate).length,
  ]);
  return {
    columns: ["Emp code", "Name", "Department", "Month days", "Working days", "Present", "Late", "Half day (0.5)", "Absent", "Week off", "Holiday", "Payable days", "Total hours", "Late count"],
    rows,
  };
}

const BUILDERS: Record<ReportType, (f: ReportFilters) => ReportResult> = {
  daily,
  muster,
  late,
  blocked,
  punch_audit: punchAudit,
  payroll,
};

export const buildReport = (type: ReportType, f: ReportFilters) => BUILDERS[type](f);

/** Human summary of the filters used, for headers and export history. */
export function describeFilters(type: ReportType, f: ReportFilters) {
  const parts: string[] = [];
  const keys = reportDef(type).filters;
  if (keys.includes("date")) parts.push(fmtDate(f.date));
  if (keys.includes("month")) parts.push(fmtMonth(f.month));
  if (keys.includes("range")) parts.push(`${shortDate(f.from)} – ${shortDate(f.to)}`);
  if (keys.includes("site")) parts.push(siteById(f.siteId)?.name ?? "All sites");
  if (keys.includes("dept") && f.deptId) parts.push(deptById(f.deptId)?.name ?? "");
  if (keys.includes("reason") && f.reason) parts.push(humanize(f.reason));
  if (keys.includes("user") && f.userId) parts.push(userById(f.userId)?.fullName ?? "");
  return parts.filter(Boolean).join(" · ");
}

export function toCsv(result: ReportResult) {
  const esc = (v: Cell) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [result.columns, ...result.rows].map((r) => r.map(esc).join(",")).join("\n");
}

/** Browser download (call from an event handler only). */
export function downloadCsv(filename: string, result: ReportResult) {
  const blob = new Blob([`﻿${toCsv(result)}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const reportFilename = (type: ReportType, f: ReportFilters) => {
  const keys = reportDef(type).filters;
  const scope = keys.includes("date") ? f.date : keys.includes("month") ? f.month : `${f.from}_${f.to}`;
  return `${type}_${scope}.csv`;
};

export const trackedUsers = users.filter((u) => u.isAttendanceTracked);
