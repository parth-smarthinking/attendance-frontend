/** Blocked-attempt payloads (BRD 7.6). Used by W6 Blocked attempts and the dashboard KPI. */

import type { DateRangeQuery, Id, IsoDateTime, LatLngDto, ListQuery, PunchType, SiteRef, UserRef } from "./common";
import type { BlockReason } from "@/lib/types";

/* ---------- GET /blocked-attempts ---------- */

export interface BlockedAttemptListQuery extends ListQuery, DateRangeQuery {
  user_id?: Id;
  reason?: BlockReason;
  source?: "SERVER" | "CLIENT";
}

export interface BlockedAttemptDto {
  id: Id;
  user: UserRef;
  attempt_type: PunchType;
  reason: BlockReason;
  server_time: IsoDateTime;
  location: LatLngDto | null;
  accuracy_m: number | null;
  nearest_site: SiteRef | null;
  distance_from_site_m: number | null;
  device_uid: string | null;
  device: { id: Id; model: string | null; platform: "ANDROID" | "IOS" } | null;
  is_mocked: boolean | null;
  is_rooted: boolean | null;
  source: "SERVER" | "CLIENT";
  /** Extra data: provider, OS, error text. */
  details: Record<string, unknown>;
}
