/** Site payloads (BRD 7.5). Used by W12 Sites, W13 Add/Edit site. */

import type { GeofenceType, Id, IsoDateTime, LatLngDto, ListQuery, TimeOfDay } from "./common";
import type { SiteStatus } from "@/lib/types";

/* ---------- GET /sites ---------- */

export interface SiteListQuery extends ListQuery {
  status?: SiteStatus;
}

/** Geofence only: what the map needs. */
export interface SiteGeofenceDto {
  id: Id;
  name: string;
  geofence_type: GeofenceType;
  /** CIRCLE: centre. POLYGON: centroid. */
  center: LatLngDto;
  radius_m: number | null;
  polygon: LatLngDto[] | null;
}

export interface SiteDto extends SiteGeofenceDto {
  code: string;
  address: string | null;
  /** null = use the global setting max_accuracy_m */
  max_accuracy_m: number | null;
  allowed_from: TimeOfDay | null;
  allowed_to: TimeOfDay | null;
  timezone: string;
  status: SiteStatus;
  assigned_users_count: number;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
}

/* ---------- POST /sites ---------- */

/**
 * CIRCLE needs center + radius_m (20-2000). POLYGON needs polygon (3-50 points, not
 * self-intersecting); the server computes the centroid, so center may be omitted.
 */
export interface CreateSiteRequest {
  code: string;
  name: string;
  address: string | null;
  geofence_type: GeofenceType;
  center?: LatLngDto;
  radius_m?: number | null;
  polygon?: LatLngDto[] | null;
  max_accuracy_m: number | null;
  allowed_from: TimeOfDay | null;
  allowed_to: TimeOfDay | null;
}
export type CreateSiteResponse = SiteDto;

/* ---------- PATCH /sites/:id ---------- */

export type UpdateSiteRequest = Partial<CreateSiteRequest> & { status?: SiteStatus };
export type UpdateSiteResponse = SiteDto;

/* DELETE /sites/:id: soft delete, 204. Fails with CONFLICT while users are assigned. */
