/**
 * W15 report definitions. The server builds every report (GET /reports/<path>, BRD 7.7) with the BRD
 * W15 columns; this file holds the picker entries, the filters each report takes, and small helpers.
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
import type { ReportPreview as ApiPreview } from "@/lib/admin-portal/api";
import { fmtDate, humanize } from "@/lib/format";
import type { AttendanceStatus } from "@/lib/types";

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
  /** Rows across all pages (the server pages the preview). */
  total: number;
  /** Column indexes that hold a muster status letter. */
  letterColumns?: number[];
  /** Column index that holds an attendance status label. */
  statusColumn?: number;
}

export interface ReportDef {
  type: ReportType;
  /** GET /reports/<path> */
  path: string;
  title: string;
  description: string;
  icon: LucideIcon;
  /** Only the filters the API accepts for this report. */
  filters: FilterKey[];
}

export const REPORTS: ReportDef[] = [
  { type: "daily", path: "daily", title: "Daily attendance", description: "Every employee's in/out, site, worked hours and status for one day", icon: CalendarDays, filters: ["date", "site", "dept"] },
  { type: "muster", path: "muster", title: "Monthly muster", description: "Employee x day grid of status letters with monthly totals", icon: ClipboardList, filters: ["month", "site", "dept"] },
  { type: "late", path: "late", title: "Late comers", description: "Late days, total and average late minutes per employee", icon: AlarmClock, filters: ["range", "dept"] },
  { type: "blocked", path: "blocked", title: "Blocked attempts", description: "Rejected punches with reason, location, accuracy and device", icon: ShieldAlert, filters: ["range", "dept", "reason"] },
  { type: "punch_audit", path: "punch-audit", title: "Punch audit", description: "Raw punches with GPS, device time and review status", icon: Fingerprint, filters: ["range", "dept", "user"] },
  { type: "payroll", path: "payroll", title: "Payroll summary", description: "Payable days, hours and late count per employee for a month", icon: Wallet, filters: ["month", "dept"] },
];

export const reportDef = (type: ReportType) => REPORTS.find((r) => r.type === type)!;

/** Today for single-day reports, this month for monthly ones, the last 14 days for ranges. */
export function defaultFilters(today: string): ReportFilters {
  const from = new Date(`${today}T00:00:00Z`);
  from.setUTCDate(from.getUTCDate() - 13);
  return {
    date: today,
    month: today.slice(0, 7),
    from: from.toISOString().slice(0, 10),
    to: today,
    siteId: "",
    deptId: "",
    reason: "",
    userId: "",
  };
}

/** The query (and export `filters`) for a report: only the keys that report accepts. */
export function toApiFilters(type: ReportType, f: ReportFilters): Record<string, string | undefined> {
  const keys = reportDef(type).filters;
  return {
    ...(keys.includes("date") ? { date: f.date } : {}),
    ...(keys.includes("month") ? { month: f.month } : {}),
    ...(keys.includes("range") ? { from: f.from, to: f.to } : {}),
    ...(keys.includes("site") && f.siteId ? { site_id: f.siteId } : {}),
    ...(keys.includes("dept") && f.deptId ? { department_id: f.deptId } : {}),
    ...(keys.includes("reason") && f.reason ? { reason: f.reason } : {}),
    ...(keys.includes("user") && f.userId ? { user_id: f.userId } : {}),
  };
}

const STATUS_LABEL = Object.fromEntries(Object.entries(STATUS_META).map(([k, m]) => [k, m.label])) as Record<AttendanceStatus, string>;

/** Server preview → table cells. Status codes become labels; muster day columns (d1..d31) render as letters. */
export function toResult(p: ApiPreview): ReportResult {
  const letterColumns = p.columns.flatMap((c, i) => (/^d\d+$/.test(c.key) ? [i] : []));
  const statusIndex = p.columns.findIndex((c) => c.key === "status");
  return {
    columns: p.columns.map((c) => c.header),
    rows: p.rows.map((r) =>
      p.columns.map((c, i) => {
        const v = r[c.key];
        if (v == null || v === "") return "–";
        if (i === statusIndex && typeof v === "string") return STATUS_LABEL[v as AttendanceStatus] ?? humanize(v);
        return v;
      }),
    ),
    total: p.total,
    letterColumns,
    statusColumn: statusIndex >= 0 ? statusIndex : undefined,
  };
}

const MONTH_FMT = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", month: "long", year: "numeric" });
export const fmtMonth = (ym: string) => MONTH_FMT.format(new Date(`${ym}-01T00:00:00Z`));
const shortDate = (ymd: string) => fmtDate(ymd).slice(0, 6);

/** Human summary of the filters used, for headers and export history. */
export function describeFilters(
  type: ReportType,
  f: ReportFilters,
  names: { site: (id: string) => string | undefined; dept: (id: string) => string | undefined; user: (id: string) => string | undefined },
) {
  const parts: string[] = [];
  const keys = reportDef(type).filters;
  if (keys.includes("date")) parts.push(fmtDate(f.date));
  if (keys.includes("month")) parts.push(fmtMonth(f.month));
  if (keys.includes("range")) parts.push(`${shortDate(f.from)} – ${shortDate(f.to)}`);
  if (keys.includes("site")) parts.push(f.siteId ? (names.site(f.siteId) ?? "") : "All sites");
  if (keys.includes("dept") && f.deptId) parts.push(names.dept(f.deptId) ?? "");
  if (keys.includes("reason") && f.reason) parts.push(humanize(f.reason));
  if (keys.includes("user") && f.userId) parts.push(names.user(f.userId) ?? "");
  return parts.filter(Boolean).join(" · ");
}

export const reportFilename = (type: ReportType, f: ReportFilters, format: "XLSX" | "PDF") => {
  const keys = reportDef(type).filters;
  const scope = keys.includes("date") ? f.date : keys.includes("month") ? f.month : `${f.from}_${f.to}`;
  return `${type}_${scope}.${format.toLowerCase()}`;
};
