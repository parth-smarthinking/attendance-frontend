/**
 * Analytics payloads (Phase 3, BRD 10.4, W22): 12-month attendance, late and blocked-attempt
 * trends, and a department comparison. The backend lists GET /analytics/overview but doesn't
 * publish its parameters or fields yet: the shapes below are a proposal for the backend team to
 * confirm. Managers get their own team only (scope TEAM); Admin and Super Admin get everyone.
 */

import type { BlockReason } from "@/lib/types";

import type { Id } from "./common";

/* ---------- GET /analytics/overview ---------- */

export interface AnalyticsOverviewQuery {
  /** First month, YYYY-MM. From and To span at most 12 months; default the last 12 months. */
  from: string;
  /** Last month, YYYY-MM (inclusive). */
  to: string;
  department_id?: Id;
  site_id?: Id;
}

export interface AnalyticsTotalsDto {
  /** People counted in the range (after the filters). */
  employees: number;
  /** Days with a check-in / scheduled working days, 0-100 with one decimal. */
  attendance_pct: number;
  /** Late days / days with a check-in, 0-100 with one decimal. */
  late_pct: number;
  late_count: number;
  blocked_attempts: number;
}

export interface AnalyticsMonthDto extends Omit<AnalyticsTotalsDto, "employees"> {
  /** YYYY-MM */
  month: string;
}

export interface AnalyticsDepartmentDto {
  department_id: Id;
  department_name: string;
  employees: number;
  attendance_pct: number;
  late_pct: number;
  late_count: number;
}

export interface AnalyticsOverviewDto {
  from: string;
  to: string;
  scope: "ALL" | "TEAM";
  totals: AnalyticsTotalsDto;
  /** One per month from `from` to `to`, oldest first. */
  months: AnalyticsMonthDto[];
  departments: AnalyticsDepartmentDto[];
  /** Largest first; reasons with no attempts are left out. */
  blocked_by_reason: { reason: BlockReason; count: number }[];
}
