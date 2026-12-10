"use client";

/**
 * W22 Analytics: attendance, late and blocked-attempt trends by month, and a department comparison
 * (GET /analytics/overview). Managers get their own team; the server works that out from the token.
 */

import { fromAnalyticsOverview, type AnalyticsOverviewDto } from "@/lib/api";
import { todayIso } from "@/lib/today";
import type { AnalyticsOverview } from "@/lib/types";

import { adminApi as api } from "./session";

/** BRD 10.4: From and To span at most 12 months. */
export const ANALYTICS_MAX_MONTHS = 12;

/** YYYY-MM shifted by n months. */
export function addMonths(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

/** Months from `from` to `to`, inclusive (0 when to is before from). */
export function monthSpan(from: string, to: string) {
  const [fy, fm] = from.split("-").map(Number);
  const [ty, tm] = to.split("-").map(Number);
  return Math.max(0, (ty - fy) * 12 + (tm - fm) + 1);
}

/** Why a From / To month pair can't be used, or null when it's fine. */
export function rangeError(from: string, to: string): string | null {
  if (!/^\d{4}-\d{2}$/.test(from) || !/^\d{4}-\d{2}$/.test(to)) return "Pick both a From and a To month.";
  if (to < from) return "To must be the same month as From or later.";
  if (monthSpan(from, to) > ANALYTICS_MAX_MONTHS) return "The range can be at most 12 months.";
  return null;
}

/** Last day of a YYYY-MM month, as YYYY-MM-DD. */
const lastDay = (month: string) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).toISOString().slice(0, 10);

/**
 * The page picks whole months; the server takes dates. From is the 1st of the From month, To the
 * last day of the To month (today at most).
 */
export async function getAnalyticsOverview(q: { from: string; to: string; department_id?: string; site_id?: string }): Promise<AnalyticsOverview> {
  const today = todayIso();
  const to = lastDay(q.to) < today ? lastDay(q.to) : today;
  const dto = await api.get<AnalyticsOverviewDto>("/analytics/overview", {
    query: { from: `${q.from}-01`, to, department_id: q.department_id, site_id: q.site_id },
  });
  return fromAnalyticsOverview(dto);
}
