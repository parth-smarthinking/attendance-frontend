"use client";

/** Travel requests (GET /travel-requests, POST /travel-requests/:id/approve|reject). */

import { adminApi as api } from "./session";

export type TravelStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export interface TravelDestination {
  id: string;
  seq: number;
  site: { id: string; code: string; name: string } | null;
  name: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  radiusM: number;
}

export interface TravelRow {
  id: string;
  user: { id: string; fullName: string; employeeCode: string };
  startDate: string;
  endDate: string;
  purpose: string;
  status: TravelStatus;
  approver: string | null;
  approverRemark: string | null;
  decidedAt: string | null;
  createdAt: string;
  destinations: TravelDestination[];
}

type Person = { id: string; full_name: string; employee_code: string };
export interface TravelDto {
  id: string;
  user: Person;
  start_date: string;
  end_date: string;
  purpose: string;
  status: TravelStatus;
  approver: Person | null;
  approver_remark: string | null;
  decided_at: string | null;
  created_at: string;
  destinations: { id: string; seq: number; site: { id: string; code: string; name: string } | null; name: string; address: string | null; lat: number | null; lng: number | null; radius_m: number }[];
}

export const toTravelRow = (t: TravelDto): TravelRow => ({
  id: t.id,
  user: { id: t.user.id, fullName: t.user.full_name, employeeCode: t.user.employee_code },
  startDate: t.start_date,
  endDate: t.end_date,
  purpose: t.purpose,
  status: t.status,
  approver: t.approver?.full_name ?? null,
  approverRemark: t.approver_remark,
  decidedAt: t.decided_at,
  createdAt: t.created_at,
  destinations: t.destinations.map((d) => ({ id: d.id, seq: d.seq, site: d.site, name: d.name, address: d.address, lat: d.lat, lng: d.lng, radiusM: d.radius_m })),
});

/** Trips of the people the signed-in admin oversees, newest first. */
/** Trips waiting for a decision, for the top-bar bell. */
export async function pendingTravelSummary(limit = 3) {
  const res = await api.page<TravelDto>("/travel-requests", { status: "PENDING", page: 1, limit });
  return { total: res.meta.total, latest: res.data.map(toTravelRow) };
}

export const listTravelRequests = async () => (await api.all<TravelDto>("/travel-requests")).map(toTravelRow);

/** A remark is required to reject. */
export async function decideTravelRequest(id: string, action: "approve" | "reject", remark: string) {
  const text = remark.trim();
  return toTravelRow(await api.post<TravelDto>(`/travel-requests/${id}/${action}`, text ? { remark: text } : {}));
}
