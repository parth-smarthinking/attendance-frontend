"use client";

/**
 * Regularizations (BRD 9.3 /regularizations): an employee asks to fix a day's check-in /
 * check-out; list + approve / reject. Admin, Super Admin, and a Manager for their team.
 */

import { fromRegularization, istClock, type AttendanceDayDetailDto, type RegularizationDto } from "@/lib/api";
import { businessToday } from "@/lib/format";
import type { Regularization } from "@/lib/types";

import { loadRefData } from "./ref-data";
import { adminApi as api } from "./session";

export type RegularizationRow = Regularization & {
  user: { id: string; fullName: string; employeeCode: string };
  department: { name: string } | null;
  site: { id: string; name: string } | null;
  /** Whoever decided the request (null while pending). */
  approver: string | null;
};

export type RegularizationDecision = "approve" | "reject";

const toRow = (r: RegularizationDto): RegularizationRow => ({
  ...fromRegularization(r),
  user: { id: r.user.id, fullName: r.user.fullName, employeeCode: r.user.employeeCode },
  department: r.user.department ? { name: r.user.department.name } : null,
  site: r.site,
  approver: r.approver?.fullName ?? null,
});

/** Every request the signed-in person may see, newest first. */
export const listRegularizations = async (): Promise<RegularizationRow[]> =>
  (await api.all<RegularizationDto>("/regularizations", { sort: "-created_at" })).map(toRow);

/** Site filter options. */
export async function loadRegularizationFilters() {
  const ref = await loadRefData();
  return { sites: ref.sites.map(({ id, name }) => ({ id, name })) };
}

/** Approve (adds the requested punches) or reject. The remark is required to reject. */
export async function decideRegularization(id: string, action: RegularizationDecision, remark: string) {
  const text = remark.trim();
  return toRow(await api.post<RegularizationDto>(`/regularizations/${id}/${action}`, text ? { remark: text } : {}));
}

/** The check-in / check-out the attendance day has now (IST, HH:mm), for the details popup. */
export async function loadRecordedTimes(attendanceDayId: string): Promise<{ in: string | null; out: string | null }> {
  const day = await api.get<AttendanceDayDetailDto>(`/attendance/${attendanceDayId}`);
  return { in: istClock(day.check_in_at), out: istClock(day.check_out_at) };
}

/** Today's business date (IST). */
export const regularizationToday = () => businessToday();
