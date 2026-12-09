"use client";

/**
 * W18 Leave requests: list + approve / reject.
 *
 * DUMMY DATA for now. The backend has no leave endpoints yet, so the requests below are written
 * in the wire format (LeaveRequestDto) and go through the same mapper the real call will use.
 * To connect the backend, replace the bodies marked "backend:" with the call next to them.
 */

import { fromLeaveRequest, type LeaveRequestDto, type LeaveTypeRef } from "@/lib/api";
import { departments, holidays, TODAY, users } from "@/lib/mock-data";
import type { HalfDaySession, LeaveRequest, LeaveRequestStatus } from "@/lib/types";

export type LeaveRequestRow = LeaveRequest & {
  user: { id: string; fullName: string; employeeCode: string };
  department: { id: string; name: string } | null;
  leaveType: { id: string; code: string; name: string; isPaid: boolean };
  /** The manager the request waits on, or whoever decided it. */
  approver: string | null;
};

export type LeaveDecision = "approve" | "reject";

const toLeaveRequestRow = (r: LeaveRequestDto): LeaveRequestRow => ({
  ...fromLeaveRequest(r),
  user: { id: r.user.id, fullName: r.user.full_name, employeeCode: r.user.employee_code },
  department: r.department,
  leaveType: { id: r.leave_type.id, code: r.leave_type.code, name: r.leave_type.name, isPaid: r.leave_type.is_paid },
  approver: r.approver?.full_name ?? null,
});

/** backend: (await api.all<LeaveRequestDto>("/leave-requests")).map(toLeaveRequestRow) */
export async function listLeaveRequests(): Promise<LeaveRequestRow[]> {
  await latency();
  return store.map(toLeaveRequestRow);
}

/** Filter options. backend: GET /leave-types (W20 Leave types) and listDepartments(). */
export async function loadLeaveFilters() {
  return {
    leaveTypes: LEAVE_TYPES.map(({ id, code, name }) => ({ id, code, name })),
    departments: departments.map(({ id, name }) => ({ id, name })),
  };
}

/**
 * backend: toLeaveRequestRow(await api.post<LeaveRequestDto>(`/leave-requests/${id}/${action}`, { remark }))
 * Only PENDING requests can be decided. The remark is required to reject.
 */
export async function decideLeaveRequest(id: string, action: LeaveDecision, remark: string, by: { id: string; name: string }) {
  await latency();
  const r = store.find((x) => x.id === id);
  if (!r) throw new Error("This leave request no longer exists.");
  if (r.status !== "PENDING") throw new Error("This leave request was already decided.");
  if (action === "reject" && remark.trim().length < 3) throw new Error("A remark is required to reject a leave request.");
  r.status = action === "approve" ? "APPROVED" : "REJECTED";
  r.remark = remark.trim() || null;
  r.approver = { id: by.id || "me", full_name: by.name || "You" };
  r.decided_at = new Date().toISOString();
  return toLeaveRequestRow(r);
}

/* ------------------------------- dummy data ------------------------------- */

const latency = () => new Promise((res) => setTimeout(res, 350));

const LEAVE_TYPES: LeaveTypeRef[] = [
  { id: "lt1", code: "CL", name: "Casual leave", is_paid: true },
  { id: "lt2", code: "SL", name: "Sick leave", is_paid: true },
  { id: "lt3", code: "EL", name: "Earned leave", is_paid: true },
  { id: "lt4", code: "CO", name: "Comp off", is_paid: true },
  { id: "lt5", code: "LWP", name: "Leave without pay", is_paid: false },
];

const HOLIDAY_DATES = new Set(holidays.filter((h) => !h.isOptional && !h.siteId).map((h) => h.date));

/** Working days in [from, to]: Sundays and company holidays are not charged. */
function workingDays(from: string, to: string, half: HalfDaySession | null) {
  if (half) return 0.5;
  let n = 0;
  for (let d = new Date(`${from}T00:00:00Z`); d <= new Date(`${to}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
    if (d.getUTCDay() !== 0 && !HOLIDAY_DATES.has(d.toISOString().slice(0, 10))) n++;
  }
  return n;
}

const pdf = (name: string, kb: number) => ({ key: `leave/${name}`, file_name: name, size_bytes: kb * 1024, mime_type: "application/pdf" });
const jpg = (name: string, kb: number) => ({ key: `leave/${name}`, file_name: name, size_bytes: kb * 1024, mime_type: "image/jpeg" });

type Seed = {
  user: number;
  type: string;
  applied: string;
  from: string;
  to?: string;
  half?: HalfDaySession;
  reason: string;
  file?: LeaveRequestDto["attachment"];
  status?: LeaveRequestStatus;
  decided?: string;
  by?: number;
  remark?: string;
};

/** `user` and `by` are 1-based mock user numbers (u5 = 5). Dates around the demo TODAY. */
const SEEDS: Seed[] = [
  { user: 5, type: "SL", applied: `${TODAY}T03:10:00Z`, from: TODAY, to: "2026-12-09", reason: "High fever since last night, doctor advised two days of rest.", file: pdf("medical_certificate_dec.pdf", 412) },
  { user: 6, type: "CL", applied: "2026-12-07T10:45:00Z", from: "2026-12-11", half: "FIRST_HALF", reason: "Bank visit for home loan documentation." },
  { user: 8, type: "EL", applied: "2026-12-05T06:20:00Z", from: "2026-12-21", to: "2026-12-26", reason: "Family trip to Kerala, planned in advance. Handover to the shift lead is ready." },
  { user: 10, type: "CO", applied: "2026-12-07T12:05:00Z", from: "2026-12-12", reason: "Comp off for working on Sunday 30 Nov during the plant shutdown." },
  { user: 12, type: "SL", applied: `${TODAY}T02:40:00Z`, from: TODAY, half: "SECOND_HALF", reason: "Dental appointment in the afternoon.", file: jpg("appointment_slip.jpg", 238) },
  { user: 14, type: "LWP", applied: "2026-12-04T09:00:00Z", from: "2026-12-15", to: "2026-12-17", reason: "Personal work in native village. Casual leave is exhausted." },
  { user: 20, type: "CL", applied: "2026-12-06T05:30:00Z", from: "2026-12-10", reason: "Attending a cousin's wedding." },
  { user: 24, type: "EL", applied: `${TODAY}T04:15:00Z`, from: "2027-01-04", to: "2027-01-08", reason: "Annual vacation with family." },
  { user: 25, type: "SL", applied: `${TODAY}T01:50:00Z`, from: TODAY, reason: "Migraine, unable to travel to site today." },
  { user: 28, type: "CO", applied: `${TODAY}T04:30:00Z`, from: "2026-12-19", reason: "Comp off against the extra shift on 22 Nov (stock audit)." },

  { user: 7, type: "EL", applied: "2026-11-24T07:15:00Z", from: "2026-12-01", to: "2026-12-05", reason: "Sister's wedding.", status: "APPROVED", decided: "2026-11-25T05:20:00Z", remark: "Approved. Handover done to the shift lead." },
  { user: 9, type: "SL", applied: "2026-12-02T03:05:00Z", from: "2026-12-02", to: "2026-12-03", reason: "Viral infection.", file: pdf("prescription_02dec.pdf", 186), status: "APPROVED", decided: "2026-12-02T06:40:00Z" },
  { user: 11, type: "CL", applied: "2026-11-28T11:30:00Z", from: TODAY, reason: "Parent-teacher meeting and school admission work.", status: "APPROVED", decided: "2026-11-29T04:10:00Z", by: 2 },
  { user: 13, type: "CL", applied: "2026-12-01T08:00:00Z", from: "2026-12-04", half: "FIRST_HALF", reason: "Passport appointment at PSK in the morning.", status: "APPROVED", decided: "2026-12-01T09:25:00Z" },
  { user: 15, type: "EL", applied: "2026-11-20T04:40:00Z", from: "2026-12-07", to: "2026-12-09", reason: "Shifting to a new house.", status: "APPROVED", decided: "2026-11-21T05:00:00Z", remark: "Approved." },
  { user: 16, type: "CO", applied: "2026-12-03T10:10:00Z", from: "2026-12-05", reason: "Comp off for 23 Nov.", status: "REJECTED", decided: "2026-12-03T12:30:00Z", remark: "No extra shift recorded on 23 Nov in attendance." },
  { user: 19, type: "CL", applied: "2026-11-30T06:50:00Z", from: "2026-12-02", reason: "Personal work.", status: "REJECTED", decided: "2026-11-30T09:15:00Z", by: 2, remark: "Quarter-end stock audit on this day. Please pick another date." },
  { user: 21, type: "SL", applied: "2026-11-26T02:20:00Z", from: "2026-11-26", to: "2026-11-28", reason: "Food poisoning, admitted for a day.", file: pdf("discharge_summary.pdf", 954), status: "APPROVED", decided: "2026-11-26T07:45:00Z", remark: "Get well soon." },
  { user: 22, type: "LWP", applied: "2026-11-18T09:30:00Z", from: "2026-11-24", to: "2026-11-25", reason: "Travelling for a family function.", status: "REJECTED", decided: "2026-11-19T04:30:00Z", remark: "Peak dispatch week. Apply for casual leave on another date." },
  { user: 23, type: "CL", applied: "2026-11-25T05:00:00Z", from: "2026-12-01", reason: "Vehicle registration at RTO.", status: "CANCELLED", decided: "2026-11-27T03:00:00Z", remark: "Cancelled by the employee." },
  { user: 26, type: "CL", applied: "2026-11-14T08:20:00Z", from: "2026-11-17", half: "SECOND_HALF", reason: "Child's annual day function at school.", status: "APPROVED", decided: "2026-11-14T10:00:00Z" },
  { user: 27, type: "EL", applied: "2026-11-03T06:00:00Z", from: "2026-11-12", to: "2026-11-14", reason: "Diwali at home town.", status: "APPROVED", decided: "2026-11-04T04:50:00Z", by: 2 },
  { user: 31, type: "SL", applied: "2026-11-21T02:10:00Z", from: "2026-11-20", to: "2026-11-21", reason: "Back pain, advised bed rest.", status: "APPROVED", decided: "2026-11-21T06:05:00Z", remark: "Please submit the certificate on joining." },
  { user: 32, type: "CL", applied: "2026-12-06T13:40:00Z", from: "2026-12-14", reason: "Electricity connection work at the new flat." },
];

function build(): LeaveRequestDto[] {
  return SEEDS.map((s, i) => {
    const u = users[s.user - 1];
    const dept = departments.find((d) => d.id === u.departmentId) ?? null;
    const type = LEAVE_TYPES.find((t) => t.code === s.type)!;
    const approverUser = users[(s.by ?? Number((u.managerId ?? "u3").slice(1))) - 1];
    const to = s.to ?? s.from;
    return {
      id: `lr${String(i + 1).padStart(3, "0")}`,
      user: { id: u.id, full_name: u.fullName, employee_code: u.employeeCode },
      department: dept && { id: dept.id, name: dept.name },
      leave_type: type,
      applied_at: s.applied,
      from_date: s.from,
      to_date: to,
      days: workingDays(s.from, to, s.half ?? null),
      half_day: s.half ?? null,
      reason: s.reason,
      attachment: s.file ?? null,
      status: s.status ?? "PENDING",
      approver: { id: approverUser.id, full_name: approverUser.fullName },
      decided_at: s.decided ?? null,
      remark: s.remark ?? null,
    };
  });
}

/** Kept for the browser session so decisions survive navigating away and back. */
const store: LeaveRequestDto[] = build();

/** For the KPI row: requests whose leave covers `day`. */
export const coversDay = (r: Pick<LeaveRequest, "fromDate" | "toDate">, day: string) => r.fromDate <= day && day <= r.toDate;

/** The dummy data is dated around the mock TODAY, not the real date. */
export { TODAY as LEAVE_TODAY };
