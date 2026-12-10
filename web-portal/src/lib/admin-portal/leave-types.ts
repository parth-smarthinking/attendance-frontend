"use client";

/** Leave types: list, add, edit, activate / deactivate (BRD 9.3 /leave-types, Admin and Super Admin). */

import { fromLeaveType, toLeaveTypeRequest, type LeaveTypeDto } from "@/lib/api";
import type { LeaveType } from "@/lib/types";

import { adminApi as api } from "./session";

export const listLeaveTypes = async (): Promise<LeaveType[]> => (await api.all<LeaveTypeDto>("/leave-types")).map(fromLeaveType);

export const createLeaveType = async (t: Omit<LeaveType, "id">): Promise<LeaveType> =>
  fromLeaveType(await api.post<LeaveTypeDto>("/leave-types", toLeaveTypeRequest(t)));

/** Sends only the fields given (e.g. { isActive } for the activate / deactivate toggle). */
export async function updateLeaveType(id: string, t: Partial<Omit<LeaveType, "id">>): Promise<LeaveType> {
  const full = toLeaveTypeRequest({ code: "", name: "", isPaid: true, yearlyQuota: 0, carryForwardMax: 0, allowHalfDay: true, attachmentRule: "NONE", attachmentAfterDays: null, isActive: true, ...t });
  const body: Partial<typeof full> = {};
  if (t.code !== undefined) body.code = full.code;
  if (t.name !== undefined) body.name = full.name;
  if (t.isPaid !== undefined) body.is_paid = full.is_paid;
  if (t.yearlyQuota !== undefined) body.yearly_quota = full.yearly_quota;
  if (t.carryForwardMax !== undefined) body.carry_forward_max = full.carry_forward_max;
  if (t.allowHalfDay !== undefined) body.allow_half_day = full.allow_half_day;
  if (t.attachmentRule !== undefined) body.requires_attachment_after_days = full.requires_attachment_after_days;
  if (t.isActive !== undefined) body.is_active = full.is_active;
  return fromLeaveType(await api.patch<LeaveTypeDto>(`/leave-types/${id}`, body));
}
