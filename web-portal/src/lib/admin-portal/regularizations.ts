"use client";

/**
 * W21 Regularizations: an employee asks to fix a day's check-in / check-out; list + approve / reject.
 *
 * DUMMY DATA for now. The requests below are written in the wire format (RegularizationDto) and go
 * through the same mapper the real call will use. To connect the backend, replace the bodies
 * marked "backend:" with the call next to them.
 */

import { fromRegularization, type RegularizationDto } from "@/lib/api";
import { departments, sites, TODAY, users } from "@/lib/mock-data";
import type { Regularization, RegularizationType, RequestStatus } from "@/lib/types";

export type RegularizationRow = Regularization & {
  user: { id: string; fullName: string; employeeCode: string };
  department: { id: string; name: string } | null;
  site: { id: string; name: string } | null;
  /** The manager the request waits on, or whoever decided it. */
  approver: string | null;
};

export type RegularizationDecision = "approve" | "reject";

const toRow = (r: RegularizationDto): RegularizationRow => ({
  ...fromRegularization(r),
  user: { id: r.user.id, fullName: r.user.full_name, employeeCode: r.user.employee_code },
  department: r.department,
  site: r.site,
  approver: r.approver?.full_name ?? null,
});

/** backend: (await api.all<RegularizationDto>("/regularizations")).map(toRow) */
export async function listRegularizations(): Promise<RegularizationRow[]> {
  await latency();
  return store.map(toRow);
}

/** Filter options. backend: listSites() and listDepartments(). */
export async function loadRegularizationFilters() {
  return { sites: sites.map(({ id, name }) => ({ id, name })) };
}

/**
 * backend: toRow(await api.post<RegularizationDto>(`/regularizations/${id}/${action}`, { remark }))
 * Only PENDING requests can be decided. The remark is required to reject.
 */
export async function decideRegularization(id: string, action: RegularizationDecision, remark: string, by: { id: string; name: string }) {
  await latency();
  const r = store.find((x) => x.id === id);
  if (!r) throw new Error("This regularization request no longer exists.");
  if (r.status !== "PENDING") throw new Error("This regularization request was already decided.");
  if (action === "reject" && remark.trim().length < 3) throw new Error("A remark is required to reject a regularization request.");
  r.status = action === "approve" ? "APPROVED" : "REJECTED";
  r.remark = remark.trim() || null;
  r.approver = { id: by.id || "me", full_name: by.name || "You" };
  r.decided_at = new Date().toISOString();
  return toRow(r);
}

/** The dummy data is dated around the mock TODAY, not the real date. */
export { TODAY as REGULARIZATION_TODAY };

/* ------------------------------- dummy data ------------------------------- */

const latency = () => new Promise((res) => setTimeout(res, 350));

type Seed = {
  user: number;
  /** Days before TODAY of the attendance date. */
  ago: number;
  type: RegularizationType;
  /** Requested / recorded times, IST HH:mm. */
  inAt?: string;
  outAt?: string;
  recIn?: string;
  recOut?: string;
  reason: string;
  /** Hours after the attendance day's midnight IST that the request was raised. */
  raisedAfterH: number;
  status?: RequestStatus;
  by?: number;
  remark?: string;
};

/** `user` and `by` are 1-based mock user numbers (u6 = 6). */
const SEEDS: Seed[] = [
  { user: 6, ago: 1, type: "MISSED_CHECK_OUT", outAt: "18:35", recIn: "09:28", reason: "Phone battery died before I could check out.", raisedAfterH: 30 },
  { user: 9, ago: 1, type: "MISSED_CHECK_IN", inAt: "09:20", recOut: "18:42", reason: "App was not opening in the morning, checked in late on paper with the security guard.", raisedAfterH: 28 },
  { user: 13, ago: 2, type: "WRONG_TIME", inAt: "09:05", recIn: "10:47", recOut: "18:30", reason: "GPS was not getting a fix at the gate, check-in went through only at 10:47.", raisedAfterH: 34 },
  { user: 20, ago: 2, type: "MISSED_BOTH", inAt: "09:30", outAt: "18:30", reason: "Was at the client site in Sanand all day for the installation, no network.", raisedAfterH: 40 },
  { user: 24, ago: 1, type: "MISSED_CHECK_OUT", outAt: "19:10", recIn: "09:32", reason: "Left in a hurry for a family emergency, forgot to check out.", raisedAfterH: 33 },
  { user: 27, ago: 3, type: "WRONG_TIME", outAt: "20:15", recIn: "09:25", recOut: "18:31", reason: "Stayed back for the stock count. Checked out by mistake at 18:31 and kept working.", raisedAfterH: 50 },
  { user: 31, ago: 4, type: "MISSED_CHECK_IN", inAt: "08:58", recOut: "18:05", reason: "Forgot to check in, was at my desk from 9.", raisedAfterH: 58 },

  { user: 7, ago: 6, type: "MISSED_CHECK_OUT", outAt: "18:30", recIn: "09:30", reason: "Phone switched off.", raisedAfterH: 26, status: "APPROVED", by: 3, remark: "Confirmed with the shift lead." },
  { user: 10, ago: 7, type: "MISSED_BOTH", inAt: "09:30", outAt: "18:30", reason: "Field visit to the Changodar warehouse.", raisedAfterH: 32, status: "APPROVED", by: 3 },
  { user: 12, ago: 5, type: "WRONG_TIME", inAt: "09:00", recIn: "11:20", recOut: "18:40", reason: "Network issue in the morning.", raisedAfterH: 30, status: "REJECTED", by: 3, remark: "CCTV shows entry at 11:15. Recorded time is correct." },
  { user: 15, ago: 8, type: "MISSED_CHECK_IN", inAt: "09:25", recOut: "18:35", reason: "Forgot to check in.", raisedAfterH: 27, status: "APPROVED", by: 2, remark: "Approved. Please check in on time." },
  { user: 19, ago: 9, type: "MISSED_CHECK_OUT", outAt: "21:00", recIn: "09:40", reason: "Worked late on month-end closing.", raisedAfterH: 36, status: "REJECTED", by: 4, remark: "No approval for late work on this day. Raise an overtime request instead." },
  { user: 21, ago: 10, type: "MISSED_BOTH", inAt: "09:30", outAt: "18:30", reason: "Training at the head office, the geofence did not pick me up.", raisedAfterH: 29, status: "APPROVED", by: 2, remark: "Training attendance sheet verified." },
  { user: 25, ago: 11, type: "MISSED_CHECK_OUT", outAt: "18:20", recIn: "09:26", reason: "App crashed while checking out.", raisedAfterH: 25, status: "APPROVED", by: 3 },
  { user: 28, ago: 12, type: "WRONG_TIME", inAt: "08:45", recIn: "09:58", recOut: "18:15", reason: "Reached at 8:45 but the app took an hour to update.", raisedAfterH: 44, status: "REJECTED", by: 3, remark: "Other punches at that site went through normally at that time." },
  { user: 32, ago: 6, type: "MISSED_CHECK_IN", inAt: "09:35", recOut: "18:50", reason: "Phone was in for repair.", raisedAfterH: 31, status: "CANCELLED", remark: "Cancelled by the employee." },
  { user: 26, ago: 14, type: "MISSED_CHECK_OUT", outAt: "18:30", recIn: "09:29", reason: "Forgot to check out.", raisedAfterH: 27, status: "APPROVED", by: 4 },
];

const addDays = (ymd: string, n: number) => {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
/** IST midnight of `ymd` plus `h` hours, as UTC ISO. */
const istPlusHours = (ymd: string, h: number) => new Date(Date.parse(`${ymd}T00:00:00Z`) - 330 * 60000 + h * 3600000).toISOString();

function build(): RegularizationDto[] {
  return SEEDS.map((s, i) => {
    const u = users[s.user - 1];
    const dept = departments.find((d) => d.id === u.departmentId) ?? null;
    const site = sites.find((x) => x.id === u.primarySiteId) ?? null;
    const date = addDays(TODAY, -s.ago);
    const requestedAt = istPlusHours(date, s.raisedAfterH);
    const approverUser = users[(s.by ?? Number((u.managerId ?? "u3").slice(1))) - 1];
    const decided = s.status && s.status !== "PENDING";
    return {
      id: `rg${String(i + 1).padStart(3, "0")}`,
      user: { id: u.id, full_name: u.fullName, employee_code: u.employeeCode },
      department: dept && { id: dept.id, name: dept.name },
      site: site && { id: site.id, name: site.name },
      requested_at: requestedAt,
      date,
      type: s.type,
      requested_in: s.inAt ?? null,
      requested_out: s.outAt ?? null,
      recorded_in: s.recIn ?? null,
      recorded_out: s.recOut ?? null,
      reason: s.reason,
      status: s.status ?? "PENDING",
      approver: s.status === "CANCELLED" ? null : { id: approverUser.id, full_name: approverUser.fullName },
      decided_at: decided ? new Date(Date.parse(requestedAt) + 5 * 3600000).toISOString() : null,
      remark: s.remark ?? null,
    };
  });
}

/** Kept for the browser session so decisions survive navigating away and back. */
const store: RegularizationDto[] = build();
