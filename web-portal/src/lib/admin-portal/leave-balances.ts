"use client";

/**
 * Leave balances (BRD 9.3 /leave-balances): per employee, Opening / Credited / Used / Adjusted /
 * Balance, and HR adjustments with a reason.
 *
 * The backend keeps a balance per leave type; the screen shows one type at a time with a picker.
 * It opens on the type coded "L" when there is one, otherwise the first by code. The yearly quota
 * is credited in full at the start of the year, and adjustments are whole or half days.
 */

import { fromLeaveAdjustmentAudit, fromLeaveBalance, isApiError, type AuditLogDto, type LeaveBalanceAdjustResponse, type LeaveBalanceDto } from "@/lib/api";
import { businessToday } from "@/lib/format";
import type { LeaveAdjustment, LeaveBalance } from "@/lib/types";

import { adminApi as api } from "./session";

/** Smallest adjustment the server accepts. */
export const ADJUST_STEP = 0.5;

export type LeaveBalanceRow = LeaveBalance & {
  user: { id: string; fullName: string; employeeCode: string };
  department: { id: string; name: string } | null;
};

/** The kind of leave the screen shows, from the balances themselves (managers can't list leave types). */
export interface ShownLeaveType {
  id: string;
  code: string;
  name: string;
  yearlyQuota: number;
}

const toRow = (b: LeaveBalanceDto): LeaveBalanceRow => ({
  ...fromLeaveBalance(b),
  user: { id: b.user.id, fullName: b.user.fullName, employeeCode: b.user.employeeCode },
  department: b.user.department?.id ? { id: b.user.department.id, name: b.user.department.name } : null,
});

/** The current leave year (business date, IST). */
export const currentLeaveYear = () => Number(businessToday().slice(0, 4));

/**
 * Every visible employee's balance for the year, for every leave type, plus the types found (sorted
 * by code) and the one to open on. The server creates missing balances for active, tracked
 * employees on this call.
 */
export async function listLeaveBalances(year: number): Promise<{ rows: LeaveBalanceRow[]; leaveTypes: ShownLeaveType[]; defaultLeaveType: ShownLeaveType | null }> {
  const all = await api.all<LeaveBalanceDto>("/leave-balances", { year });
  const byId = new Map<string, ShownLeaveType>();
  for (const b of all) {
    const t = b.leave_type;
    if (!byId.has(t.id)) byId.set(t.id, { id: t.id, code: t.code, name: t.name, yearlyQuota: Number(t.yearly_quota) });
  }
  const leaveTypes = [...byId.values()].sort((a, b) => a.code.localeCompare(b.code));
  const defaultLeaveType = leaveTypes.find((t) => t.code.toUpperCase() === "L") ?? leaveTypes[0] ?? null;
  return { rows: all.map(toRow), leaveTypes, defaultLeaveType };
}

/**
 * Adjustments of one balance, newest first, from the audit log (Admin and Super Admin; a manager
 * gets an empty list).
 */
export async function listLeaveAdjustments(balance: Pick<LeaveBalance, "id" | "userId" | "year">): Promise<LeaveAdjustment[]> {
  try {
    const rows = await api.all<AuditLogDto>("/audit-logs", { entity_type: "leave_balance", entity_id: balance.id, action: "ADJUST", sort: "-created_at" });
    return rows.map((a) => fromLeaveAdjustmentAudit(a, balance.userId, balance.year)).filter((a) => a.days !== 0);
  } catch (e) {
    if (isApiError(e) && (e.code === "FORBIDDEN" || e.status === 403)) return [];
    throw e;
  }
}

/** `days` is signed (+ gives, - takes away), whole or half days. The balance can't go below zero. */
export async function adjustLeaveBalance(body: { userId: string; leaveTypeId: string; year: number; days: number; reason: string }): Promise<LeaveBalanceAdjustResponse> {
  return api.post<LeaveBalanceAdjustResponse>("/leave-balances/adjust", {
    user_id: body.userId,
    leave_type_id: body.leaveTypeId,
    year: body.year,
    days: body.days,
    reason: body.reason.trim(),
  });
}
