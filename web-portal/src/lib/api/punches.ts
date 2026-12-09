/** Punch payloads (BRD 7.6). Used by W5 Punches and the day detail (W4). */

import type { DateRangeQuery, Id, IsoDateTime, ListQuery, PunchType, SiteRef, UserRef } from "./common";
import type { Platform, PunchReview, PunchSource } from "@/lib/types";

/* ---------- GET /punches  (default range: today) ---------- */

export interface PunchListQuery extends ListQuery, DateRangeQuery {
  user_id?: Id;
  site_id?: Id;
  type?: PunchType;
  review_status?: PunchReview;
  time_mismatch?: boolean;
}

export interface PunchDto {
  id: Id;
  attendance_day_id: Id;
  user: UserRef;
  punch_type: PunchType;
  source: PunchSource;
  is_offline: boolean;
  synced_at: IsoDateTime | null;
  server_time: IsoDateTime;
  device_time: IsoDateTime | null;
  time_mismatch: boolean;
  site: SiteRef | null;
  distance_from_site_m: number | null;
  accuracy_m: number | null;
  latitude: number | null;
  longitude: number | null;
  device: { model: string | null; platform: Platform } | null;
  /** Storage key; null once retention deleted it. Show it through GET /files/signed-url. */
  selfie_key: string | null;
  review_status: PunchReview;
  review_remark: string | null;
}

/* ---------- PATCH /punches/:id/review  (Admin) ---------- */

export interface PunchReviewRequest {
  review_status: Exclude<PunchReview, "NONE">;
  remark?: string;
}
export interface PunchReviewResponse {
  id: Id;
  review_status: PunchReview;
  review_remark: string | null;
  reviewed_at: IsoDateTime;
}
