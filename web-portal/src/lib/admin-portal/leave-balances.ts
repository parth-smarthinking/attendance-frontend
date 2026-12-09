"use client";

/**
 * W19 Leave balances: per employee, Opening / Credited / Used / Adjusted / Balance.
 * One kind of leave: 15 days a year, credited 1.25 per month. Nothing carries over (Opening 0).
 *
 * DUMMY DATA for now, written in the wire format (LeaveBalanceDto) and mapped with the same
 * mappers the real call will use. To connect the backend, replace the bodies marked "backend:"
 * with the call next to them.
 *
 * "Used" includes leave approved on W18 Leave requests in this session, so the two screens agree.
 */

import { fromLeaveAdjustment, fromLeaveBalance, type LeaveAdjustmentDto, type LeaveBalanceDto } from "@/lib/api";
import { departments, TODAY, users } from "@/lib/mock-data";
import { hash01 } from "@/lib/mock-utils";
import type { LeaveAdjustment, LeaveBalance } from "@/lib/types";

import { approvedLeaveDays } from "./leave-requests";

/** Leave policy. */
export const LEAVES_PER_YEAR = 15;
export const LEAVES_PER_MONTH = LEAVES_PER_YEAR / 12;

export type LeaveBalanceRow = LeaveBalance & {
  user: { id: string; fullName: string; employeeCode: string };
  department: { id: string; name: string } | null;
};

const toRow = (b: LeaveBalanceDto): LeaveBalanceRow => ({
  ...fromLeaveBalance(b),
  user: { id: b.user.id, fullName: b.user.full_name, employeeCode: b.user.employee_code },
  department: b.department,
});

/** The current leave year of the demo data (dated around the mock TODAY). */
export const CURRENT_LEAVE_YEAR = Number(TODAY.slice(0, 4));

/** backend: (await api.all<LeaveBalanceDto>("/leave-balances", { year })).map(toRow) */
export async function listLeaveBalances(year: number): Promise<LeaveBalanceRow[]> {
  await latency();
  return employees().map((u) => toRow(build(u, year)));
}

/** backend: (await api.all<LeaveAdjustmentDto>("/leave-balances/adjustments", { user_id: userId, year })).map(fromLeaveAdjustment) */
export async function listLeaveAdjustments(userId: string, year: number): Promise<LeaveAdjustment[]> {
  await latency(150);
  return adjustments
    .filter((a) => a.user_id === userId && a.year === year)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map(fromLeaveAdjustment);
}

/**
 * backend: toRow(await api.post<LeaveBalanceDto>("/leave-balances/adjust", { user_id, year, days, reason }))
 * `days` is signed (+ adds, - deducts) in steps of 0.25 (1.25 = one month); the balance can't go below zero.
 */
export async function adjustLeaveBalance(body: { userId: string; year: number; days: number; reason: string }, by: { id: string; name: string }) {
  await latency();
  const user = users.find((u) => u.id === body.userId);
  if (!user) throw new Error("This employee no longer exists.");
  if (!body.days || Math.abs(body.days * 4) % 1 !== 0) throw new Error("Days must be a non-zero multiple of 0.25.");
  if (body.reason.trim().length < 3) throw new Error("A reason is required for an adjustment.");
  const current = build(user, body.year);
  if (current.balance + body.days < 0) throw new Error(`Only ${current.balance} leave days are left to take away.`);
  adjustments.push({
    id: `adj-${adjustments.length + 1}`,
    user_id: user.id,
    year: body.year,
    days: body.days,
    reason: body.reason.trim(),
    adjusted_by: { id: by.id || "me", full_name: by.name || "You" },
    created_at: new Date().toISOString(),
  });
  return toRow(build(user, body.year));
}

/* ------------------------------- dummy data ------------------------------- */

const latency = (ms = 350) => new Promise((res) => setTimeout(res, ms));

const employees = () => users.filter((u) => u.isAttendanceTracked && u.status === "ACTIVE");

const half = (n: number) => Math.floor(n * 2) / 2;

/** Months credited in the year: up to the demo month for the current year, 12 for past years. */
const monthsCredited = (year: number) => (year < CURRENT_LEAVE_YEAR ? 12 : year > CURRENT_LEAVE_YEAR ? 0 : Number(TODAY.slice(5, 7)));

function build(u: (typeof users)[number], year: number): LeaveBalanceDto {
  const dept = departments.find((d) => d.id === u.departmentId) ?? null;
  const opening = 0;
  const months = monthsCredited(year);
  // Exactly 1.25 a month (no rounding), so every month's credit is the same.
  const credited = LEAVES_PER_MONTH * months;
  const adjusted = adjustments.filter((a) => a.user_id === u.id && a.year === year).reduce((s, a) => s + a.days, 0);
  const fromRequests = approvedLeaveDays(u.id, year);
  const available = opening + credited + adjusted;
  // HR changes made this month (Remark column).
  const thisMonth = `${year}-${String(months).padStart(2, "0")}`;
  const adjustedThisMonth = adjustments
    .filter((a) => a.user_id === u.id && a.year === year && a.created_at.startsWith(thisMonth))
    .reduce((s, a) => s + a.days, 0);
  // Leave taken before the requests on W18, kept so the balance never goes below zero.
  // Based on the yearly credit only, so an HR change moves the balance by exactly that change.
  const earlier = Math.max(0, Math.min(half(hash01(`${u.id}-${year}-used`) * (opening + credited) * 0.8), available - fromRequests));
  const used = earlier + fromRequests;
  return {
    user: { id: u.id, full_name: u.fullName, employee_code: u.employeeCode },
    department: dept && { id: dept.id, name: dept.name },
    year,
    opening,
    credited,
    last_credit: months ? { month: thisMonth, days: LEAVES_PER_MONTH } : null,
    adjusted_this_month: adjustedThisMonth,
    used,
    adjusted,
    balance: opening + credited - used + adjusted,
  };
}

type AdjSeed = [user: number, year: number, days: number, reason: string, by: number, at: string];

/** `user` and `by` are 1-based mock user numbers (u7 = 7). */
const ADJ_SEEDS: AdjSeed[] = [
  [9, 2026, -1, "Leave credited twice in March, extra day reversed.", 2, "2026-04-02T06:10:00Z"],
  [10, 2026, 1, "Extra day for working through the 30 Nov plant shutdown.", 3, "2026-12-01T09:00:00Z"],
  [12, 2026, 1, "Extra day for Diwali duty on 08 Nov.", 3, "2026-11-10T07:20:00Z"],
  [15, 2026, -3, "3 leave days encashed in the October payroll.", 2, "2026-10-31T11:45:00Z"],
  [21, 2026, 1, "Joined mid-month, pro-rata correction.", 2, "2026-02-03T04:15:00Z"],
  [26, 2026, 2, "Two Sundays worked during the year-end stock audit.", 4, "2026-12-02T08:30:00Z"],
  [28, 2026, 1, "Extra shift on 22 Nov (stock audit).", 3, "2026-11-24T05:50:00Z"],
  [7, 2025, -2, "2 leave days encashed at year end.", 2, "2025-12-29T10:00:00Z"],
  [14, 2025, 2, "Leave restored: hospitalisation covered under the medical policy.", 2, "2025-08-18T06:40:00Z"],
];

const adjustments: LeaveAdjustmentDto[] = ADJ_SEEDS.map(([user, year, days, reason, by, at], i) => {
  const approver = users[by - 1];
  return {
    id: `adj-${i + 1}`,
    user_id: users[user - 1].id,
    year,
    days,
    reason,
    adjusted_by: { id: approver.id, full_name: approver.fullName },
    created_at: at,
  };
});
