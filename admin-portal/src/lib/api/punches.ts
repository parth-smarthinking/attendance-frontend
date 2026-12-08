/** Punch payloads (BRD 7.6). Used by W5 Punches, the punch cards on W4 and the review modal. */

import type {
  DateRangeQuery,
  Id,
  IsoDateTime,
  LatLngDto,
  ListQuery,
  PunchType,
  SiteRef,
  UserRef,
} from "./common";
import type { PunchReview, PunchSource } from "@/lib/types";

/* ---------- GET /punches ---------- */

export interface PunchListQuery extends ListQuery, DateRangeQuery {
  user_id?: Id;
  site_id?: Id;
  type?: PunchType;
  review_status?: PunchReview;
  time_mismatch?: boolean;
}

export interface PunchDto {
  id: Id;
  user: UserRef;
  attendance_day_id: Id;
  punch_type: PunchType;
  source: PunchSource;
  server_time: IsoDateTime;
  device_time: IsoDateTime | null;
  location_time: IsoDateTime | null;
  location: LatLngDto | null;
  accuracy_m: number | null;
  altitude_m: number | null;
  site: SiteRef | null;
  distance_from_site_m: number | null;
  device: { id: Id; model: string | null; platform: "ANDROID" | "IOS" } | null;
  /** 5-minute signed URL; null when there is no selfie or it passed retention. */
  selfie_url: string | null;
  selfie_deleted_at: IsoDateTime | null;
  time_mismatch: boolean;
  review_status: PunchReview;
  reviewed_by: UserRef | null;
  created_by: UserRef | null;
  app_version: string | null;
}

/* ---------- PATCH /punches/:id/review  (Admin) ---------- */

export interface PunchReviewRequest {
  review_status: Exclude<PunchReview, "NONE">;
  remark?: string | null;
}
export type PunchReviewResponse = PunchDto;
