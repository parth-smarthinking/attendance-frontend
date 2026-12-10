"use client";

/**
 * W22 Analytics: 12-month attendance, late and blocked-attempt trends, and a department comparison.
 *
 * DUMMY DATA for now. The overview is written in the wire format (AnalyticsOverviewDto) and goes
 * through the same mapper the real call will use. To connect the backend, replace the body marked
 * "backend:" with the call next to it. Departments come from the real reference data (falling back
 * to the sample list when there are none or the backend doesn't answer within 1.5 s).
 */

import { fromAnalyticsOverview, type AnalyticsDepartmentDto, type AnalyticsMonthDto, type AnalyticsOverviewDto, type AnalyticsOverviewQuery } from "@/lib/api";
import { departments as sampleDepartments } from "@/lib/mock-data";
import { hash01 } from "@/lib/mock-utils";
import type { AnalyticsOverview, BlockReason, Role } from "@/lib/types";

import { loadRefData } from "./ref-data";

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

/** Why a From / To pair can't be used, or null when it's fine. */
export function rangeError(from: string, to: string): string | null {
  if (!/^\d{4}-\d{2}$/.test(from) || !/^\d{4}-\d{2}$/.test(to)) return "Pick both a From and a To month.";
  if (to < from) return "To must be the same month as From or later.";
  if (monthSpan(from, to) > ANALYTICS_MAX_MONTHS) return "The range can be at most 12 months.";
  return null;
}

/**
 * Managers get their own team only; the real server works that out from the token, the dummy needs
 * to be told who is asking.
 * backend: fromAnalyticsOverview(await adminApi.get<AnalyticsOverviewDto>("/analytics/overview", query))
 */
export async function getAnalyticsOverview(query: AnalyticsOverviewQuery, as: { id: string; role: Role }): Promise<AnalyticsOverview> {
  const problem = rangeError(query.from, query.to);
  if (problem) throw new Error(problem);
  const depts = await departmentList();
  await latency();
  return fromAnalyticsOverview(build(query, depts, as.role === "MANAGER" ? as.id : null));
}

/* ------------------------------- dummy data ------------------------------- */

const latency = (ms = 450) => new Promise((res) => setTimeout(res, ms));

/**
 * The real department names, so the dummy numbers line up with the Department filter. Waits at
 * most 1.5 s: when the backend is slow or unreachable the sample list is used straight away
 * instead of holding the page until the request times out.
 */
async function departmentList(): Promise<{ id: string; name: string }[]> {
  const timeout = new Promise<null>((res) => setTimeout(() => res(null), 1500));
  const real = loadRefData().then(
    (r) => r.departments,
    () => null,
  );
  const departments = await Promise.race([real, timeout]);
  return departments?.length ? departments : sampleDepartments;
}

/** Share of blocked attempts per reason (location problems are the most common). */
const REASON_WEIGHTS: [BlockReason, number][] = [
  ["OUTSIDE_GEOFENCE", 30],
  ["LOW_ACCURACY", 18],
  ["LOCATION_OFF", 14],
  ["STALE_LOCATION", 10],
  ["OUTSIDE_SHIFT_WINDOW", 8],
  ["DEVICE_NOT_APPROVED", 7],
  ["SELFIE_INVALID", 5],
  ["PERMISSION_DENIED", 4],
  ["MOCK_LOCATION", 3],
  ["DEVICE_COMPROMISED", 1],
];

const pct = (n: number, d: number) => (d ? Math.round((n / d) * 1000) / 10 : 0);

function build(q: AnalyticsOverviewQuery, allDepts: { id: string; name: string }[], managerId: string | null): AnalyticsOverviewDto {
  const months = Array.from({ length: monthSpan(q.from, q.to) }, (_, i) => addMonths(q.from, i));

  // Departments in scope, with their head count for these filters.
  const scoped = allDepts
    .filter((d) => !q.department_id || d.id === q.department_id)
    .filter((d, i) => !managerId || i === 0 || hash01(`${managerId}${d.id}`) < 0.35)
    .map((d) => {
      let people = 4 + Math.floor(hash01(`${d.id}emp`) * 14);
      if (q.site_id) people = hash01(`${q.site_id}${d.id}`) < 0.25 ? 0 : Math.max(1, Math.round(people * (0.2 + hash01(`${d.id}${q.site_id}f`) * 0.5)));
      if (managerId) people = Math.max(1, Math.round(people * 0.5));
      return { ...d, people };
    })
    .filter((d) => d.people > 0);

  type Cell = { scheduled: number; present: number; late: number; blocked: number };
  const cell = (d: { id: string; people: number }, month: string): Cell => {
    const k = `${d.id}${month}${q.site_id ?? ""}`;
    const mm = Number(month.slice(5));
    const scheduled = d.people * (21 + Math.floor(hash01(`${month}wd`) * 3));
    const rate = 0.86 + hash01(`${k}a`) * 0.09 - (mm === 10 || mm === 11 ? 0.04 : 0);
    const present = Math.round(scheduled * rate);
    const lateRate = 0.05 + hash01(`${k}l`) * 0.09 + (mm >= 6 && mm <= 8 ? 0.03 : 0);
    return { scheduled, present, late: Math.round(present * lateRate), blocked: Math.round(d.people * (0.2 + hash01(`${k}b`) * 0.8)) };
  };
  const grid = scoped.map((d) => months.map((m) => cell(d, m)));
  const sum = (cells: Cell[]) => cells.reduce((a, c) => ({ scheduled: a.scheduled + c.scheduled, present: a.present + c.present, late: a.late + c.late, blocked: a.blocked + c.blocked }), { scheduled: 0, present: 0, late: 0, blocked: 0 });

  const monthRows: AnalyticsMonthDto[] = months.map((month, i) => {
    const s = sum(grid.map((row) => row[i]));
    return { month, attendance_pct: pct(s.present, s.scheduled), late_pct: pct(s.late, s.present), late_count: s.late, blocked_attempts: s.blocked };
  });

  const deptRows: AnalyticsDepartmentDto[] = scoped.map((d, i) => {
    const s = sum(grid[i]);
    return { department_id: d.id, department_name: d.name, employees: d.people, attendance_pct: pct(s.present, s.scheduled), late_pct: pct(s.late, s.present), late_count: s.late };
  });

  const all = sum(grid.flat());

  // Split the blocked attempts by reason, with a little variation per filter.
  const key = `${q.from}${q.to}${q.department_id ?? ""}${q.site_id ?? ""}${managerId ?? ""}`;
  const weights = REASON_WEIGHTS.map(([reason, w]) => ({ reason, w: w * (0.6 + hash01(`${key}${reason}`) * 0.8) }));
  const totalW = weights.reduce((a, x) => a + x.w, 0);
  const byReason = weights.map((x) => ({ reason: x.reason, count: Math.floor((all.blocked * x.w) / totalW) }));
  if (byReason.length) byReason[0].count += all.blocked - byReason.reduce((a, x) => a + x.count, 0);

  return {
    from: q.from,
    to: q.to,
    scope: managerId ? "TEAM" : "ALL",
    totals: {
      employees: scoped.reduce((a, d) => a + d.people, 0),
      attendance_pct: pct(all.present, all.scheduled),
      late_pct: pct(all.late, all.present),
      late_count: all.late,
      blocked_attempts: all.blocked,
    },
    months: monthRows,
    departments: deptRows,
    blocked_by_reason: byReason.filter((x) => x.count > 0).sort((a, b) => b.count - a.count),
  };
}
