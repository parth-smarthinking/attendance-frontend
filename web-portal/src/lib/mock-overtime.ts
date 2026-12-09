/**
 * Demo overtime requests (BRD Phase 2, OT-01), derived from the attendance days in mock-data.
 *
 * Kept in its own file on purpose: mock-data.ts draws from one seeded random sequence, so
 * adding draws there would change every other page's demo data. This file only reads it and
 * uses its own hash, so the output is deterministic and the existing data is untouched.
 */
import { attendanceDays, shiftById, TODAY, userById } from "./mock-data";
import { addDays, hash01 } from "./mock-utils";
import type { OvertimeRequest, RequestStatus } from "./types";

/** BRD 9.1 OT-01 default `overtime_min_threshold`. */
export const OVERTIME_MIN_THRESHOLD = 30;

const APPROVE_REMARKS = [
  "Stock audit, approved",
  "Month-end closing work",
  "Covered for absent colleague",
  "Client visit ran late",
  "Machine breakdown, stayed for repair",
  null,
];
const REJECT_REMARKS = [
  "Not pre-approved by manager",
  "Work could wait until next shift",
  "Late check-in, extra time not counted as overtime",
];

function buildOvertime(): OvertimeRequest[] {
  const recentCutoff = addDays(TODAY, -2);
  const list: OvertimeRequest[] = [];
  for (const day of attendanceDays) {
    const shift = shiftById(day.shiftId);
    if (!shift || !day.checkOutAt || day.isAutoCheckout) continue;
    const overtimeMinutes = day.workedMinutes - shift.fullDayMin;
    if (overtimeMinutes < OVERTIME_MIN_THRESHOLD) continue;

    const r = hash01(day.id);
    const user = userById(day.userId);
    let status: RequestStatus = "PENDING";
    if (day.date < recentCutoff) status = r < 0.7 ? "APPROVED" : r < 0.85 ? "REJECTED" : "PENDING";
    const decided = status !== "PENDING";
    const approverId = decided ? (user?.managerId ?? "u2") : null;
    const remarks = status === "REJECTED" ? REJECT_REMARKS : APPROVE_REMARKS;

    list.push({
      id: `ot-${day.id}`,
      attendanceDayId: day.id,
      userId: day.userId,
      date: day.date,
      shiftId: shift.id,
      workedMinutes: day.workedMinutes,
      overtimeMinutes,
      status,
      approverId,
      approverRemark: decided ? remarks[Math.floor(r * 1000) % remarks.length] : null,
      requestedAt: day.checkOutAt,
      decidedAt: decided ? `${addDays(day.date, 1)}T0${4 + Math.floor(r * 5)}:${String(Math.floor(r * 60)).padStart(2, "0")}:00Z` : null,
    });
  }
  return list;
}

export const overtimeRequests: OvertimeRequest[] = buildOvertime();
