"use client";

/**
 * W20 Leave types: list, add, edit, activate / deactivate.
 *
 * DUMMY DATA for now, written in the wire format (LeaveTypeDto) and mapped with the same mapper
 * the real call will use. To connect the backend, replace the bodies marked "backend:" with the
 * call next to them. Holds the one kind of leave the other leave screens use (Leaves, 15 a year).
 */

import { fromLeaveType, toLeaveTypeRequest, type LeaveTypeDto } from "@/lib/api";
import type { LeaveType } from "@/lib/types";

/** backend: (await api.all<LeaveTypeDto>("/leave-types")).map(fromLeaveType) */
export async function listLeaveTypes(): Promise<LeaveType[]> {
  await latency();
  return store.map(fromLeaveType);
}

/** backend: fromLeaveType(await api.post<LeaveTypeDto>("/leave-types", toLeaveTypeRequest(t))) */
export async function createLeaveType(t: Omit<LeaveType, "id">): Promise<LeaveType> {
  await latency();
  assertUniqueCode(t.code);
  const dto: LeaveTypeDto = { id: `lt${Date.now()}`, ...toLeaveTypeRequest(t) };
  store.push(dto);
  return fromLeaveType(dto);
}

/** backend: fromLeaveType(await api.patch<LeaveTypeDto>(`/leave-types/${id}`, changes)) */
export async function updateLeaveType(id: string, t: Partial<Omit<LeaveType, "id">>): Promise<LeaveType> {
  await latency();
  const i = store.findIndex((x) => x.id === id);
  if (i < 0) throw new Error("This leave type no longer exists.");
  if (t.code) assertUniqueCode(t.code, id);
  const merged = { ...fromLeaveType(store[i]), ...t };
  store[i] = { id, ...toLeaveTypeRequest(merged) };
  return fromLeaveType(store[i]);
}

/* ------------------------------- dummy data ------------------------------- */

const latency = () => new Promise((res) => setTimeout(res, 300));

function assertUniqueCode(code: string, exceptId?: string) {
  if (store.some((x) => x.id !== exceptId && x.code.toLowerCase() === code.trim().toLowerCase())) {
    throw new Error(`A leave type with code "${code.trim().toUpperCase()}" already exists.`);
  }
}

/** Kept for the browser session so changes survive navigating away and back. */
const store: LeaveTypeDto[] = [
  {
    id: "lt1",
    code: "L",
    name: "Leaves",
    is_paid: true,
    yearly_quota: 15,
    carry_forward_max: 0,
    allow_half_day: true,
    attachment_rule: "REQUIRED_ABOVE_DAYS",
    attachment_after_days: 2,
    is_active: true,
  },
];
