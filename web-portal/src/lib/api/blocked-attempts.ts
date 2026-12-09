/** Blocked attempt payloads (BRD 7.6). Used by W6 Blocked attempts. */

import type { DateRangeQuery, Id, IsoDateTime, ListMeta, ListQuery, PunchType, SiteRef, UserRef } from "./common";
import type { BlockReason, Platform } from "@/lib/types";

/* ---------- GET /blocked-attempts  (default range: today) ---------- */

export interface BlockedAttemptListQuery extends ListQuery, DateRangeQuery {
  user_id?: Id;
  /** One or more, comma separated. */
  reason?: BlockReason | BlockReason[];
  source?: "SERVER" | "CLIENT";
}

export interface BlockedAttemptDto {
  id: Id;
  server_time: IsoDateTime;
  user: UserRef;
  attempt_type: PunchType;
  reason: BlockReason;
  nearest_site: SiteRef | null;
  distance_from_site_m: number | null;
  accuracy_m: number | null;
  latitude: number | null;
  longitude: number | null;
  device_uid: string | null;
  device: { model: string | null; platform: Platform } | null;
  is_mocked: boolean | null;
  is_rooted: boolean | null;
  source: "SERVER" | "CLIENT";
  details: Record<string, unknown> | null;
}

/** The list's meta also counts every matching row by reason. */
export interface BlockedAttemptListMeta extends ListMeta {
  summary: Partial<Record<BlockReason, number>>;
}
