"use client";

/** Leave requests: list + approve / reject (BRD 9.3 /leave-requests; Admin, Super Admin and Manager for their team). */

import { fromLeaveRequest, type LeaveRequestDto } from "@/lib/api";
import type { LeaveRequest } from "@/lib/types";
import { businessToday } from "@/lib/format";

import { loadRefData } from "./ref-data";
import { adminApi as api } from "./session";

export type LeaveRequestRow = LeaveRequest & {
  user: { id: string; fullName: string; employeeCode: string };
  department: { id: string; name: string } | null;
  leaveTypeName: string;
  /** Whoever decided the request (null while pending). */
  approver: string | null;
};

export type LeaveDecision = "approve" | "reject";

const toLeaveRequestRow = (r: LeaveRequestDto): LeaveRequestRow => ({
  ...fromLeaveRequest(r),
  user: { id: r.user.id, fullName: r.user.fullName, employeeCode: r.user.employeeCode },
  department: r.user.department?.id ? { id: r.user.department.id, name: r.user.department.name } : null,
  leaveTypeName: r.leave_type.name,
  approver: r.approver?.fullName ?? null,
});

/** Every request the signed-in person may see, newest first. */
export const listLeaveRequests = async (): Promise<LeaveRequestRow[]> =>
  (await api.all<LeaveRequestDto>("/leave-requests", { sort: "-created_at" })).map(toLeaveRequestRow);

/** Department filter options. */
export async function loadLeaveFilters() {
  const ref = await loadRefData();
  return { departments: ref.departments.map(({ id, name }) => ({ id, name })) };
}

/**
 * Approve or reject. The remark is required to reject. A decided request can only be changed by an
 * administrator, with a remark (the server checks).
 */
export async function decideLeaveRequest(id: string, action: LeaveDecision, remark: string) {
  const text = remark.trim();
  return toLeaveRequestRow(await api.post<LeaveRequestDto>(`/leave-requests/${id}/${action}`, text ? { remark: text } : {}));
}

/** For the KPI row: requests whose leave covers `day`. */
export const coversDay = (r: Pick<LeaveRequest, "fromDate" | "toDate">, day: string) => r.fromDate <= day && day <= r.toDate;

/** Today's business date (IST). */
export const leaveToday = () => businessToday();
