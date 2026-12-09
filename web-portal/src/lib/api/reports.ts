/** Report payloads (BRD 7.7). Used by W16 Reports (preview, export, recent exports). */

import type {
  AttendanceStatus,
  DepartmentRef,
  Id,
  IsoDate,
  IsoDateTime,
  IsoMonth,
  ListQuery,
  ListResponse,
  ShiftRef,
  SiteRef,
  UserRef,
} from "./common";
import type { BlockReason } from "@/lib/types";
import type { BlockedAttemptDto } from "./blocked-attempts";
import type { PunchDto } from "./punches";

export type ReportType = "daily" | "muster" | "late" | "blocked" | "punch_audit" | "payroll";
export type ExportFormat = "XLSX" | "PDF";
export type ExportStatus = "QUEUED" | "RUNNING" | "DONE" | "FAILED";

/* ---------- query params per report ---------- */

export interface DailyReportQuery extends ListQuery {
  date: IsoDate;
  site_id?: Id;
  department_id?: Id;
}
export interface MusterReportQuery {
  month: IsoMonth;
  site_id?: Id;
  department_id?: Id;
}
export interface LateReportQuery extends ListQuery {
  from: IsoDate;
  to: IsoDate;
  site_id?: Id;
  department_id?: Id;
}
export interface BlockedReportQuery extends ListQuery {
  from: IsoDate;
  to: IsoDate;
  reason?: BlockReason;
}
export interface PunchAuditReportQuery extends ListQuery {
  from: IsoDate;
  to: IsoDate;
  user_id?: Id;
}
export interface PayrollReportQuery extends ListQuery {
  month: IsoMonth;
  site_id?: Id;
  department_id?: Id;
}

/* ---------- GET /reports/daily ---------- */

export interface DailyReportRow {
  user: UserRef & { designation: string | null };
  department: DepartmentRef | null;
  shift: ShiftRef | null;
  site: SiteRef | null;
  check_in_at: IsoDateTime | null;
  check_out_at: IsoDateTime | null;
  worked_minutes: number;
  late_minutes: number;
  early_exit_minutes: number;
  status: AttendanceStatus | null;
  is_auto_checkout: boolean;
  is_manually_edited: boolean;
}
export type DailyReportResponse = ListResponse<DailyReportRow>;

/* ---------- GET /reports/muster  (user × day grid) ---------- */

export interface MusterTotals {
  present: number;
  late: number;
  half_day: number;
  absent: number;
  missed_checkout: number;
  week_off: number;
  holiday: number;
}

export interface MusterRow {
  user: UserRef;
  department: DepartmentRef | null;
  /** One entry per day in `days`; null = no record (future or not tracked). */
  statuses: (AttendanceStatus | null)[];
  totals: MusterTotals;
}

export interface MusterReportResponse {
  month: IsoMonth;
  days: IsoDate[];
  rows: MusterRow[];
}

/* ---------- GET /reports/late ---------- */

export interface LateReportRow {
  user: UserRef;
  department: DepartmentRef | null;
  late_count: number;
  total_late_minutes: number;
  avg_late_minutes: number;
}
export type LateReportResponse = ListResponse<LateReportRow>;

/* ---------- GET /reports/blocked, GET /reports/punch-audit ---------- */

export type BlockedReportResponse = ListResponse<BlockedAttemptDto>;
export type PunchAuditReportResponse = ListResponse<PunchDto>;

/* ---------- GET /reports/payroll ---------- */

export interface PayrollReportRow {
  user: UserRef;
  department: DepartmentRef | null;
  working_days: number;
  present_days: number;
  half_days: number;
  absent_days: number;
  week_offs: number;
  holidays: number;
  late_count: number;
  total_worked_minutes: number;
  payable_days: number;
}
export type PayrollReportResponse = ListResponse<PayrollReportRow>;

/* ---------- POST /reports/export ---------- */

export type ReportFiltersDto =
  | Omit<DailyReportQuery, keyof ListQuery>
  | MusterReportQuery
  | Omit<LateReportQuery, keyof ListQuery>
  | Omit<BlockedReportQuery, keyof ListQuery>
  | Omit<PunchAuditReportQuery, keyof ListQuery>
  | Omit<PayrollReportQuery, keyof ListQuery>;

export interface ReportExportRequest {
  report_type: ReportType;
  format: ExportFormat;
  filters: ReportFiltersDto;
}

export interface ReportExportDto {
  id: Id;
  report_type: ReportType;
  format: ExportFormat;
  filters: ReportFiltersDto;
  status: ExportStatus;
  row_count: number | null;
  /** Present when status is DONE. */
  download_url: string | null;
  error: string | null;
  requested_by: UserRef;
  created_at: IsoDateTime;
  completed_at: IsoDateTime | null;
}

/**
 * Small exports may return the file directly (Content-Disposition: attachment);
 * otherwise the body is { data: ReportExportDto } with status QUEUED. Poll
 * GET /reports/exports/:id until DONE or FAILED.
 */
export type ReportExportResponse = ReportExportDto;

/* ---------- GET /reports/exports  ("Exports" card; list not in BRD, assumed) ---------- */

export interface ReportExportListQuery extends ListQuery {
  status?: ExportStatus;
}
