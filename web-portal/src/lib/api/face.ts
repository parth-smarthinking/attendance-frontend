/**
 * Face enrolment payloads (Phase 3). Used by W18, the Face tab on the user detail page: face profile
 * status, enrol 3 photos, re-enrol, reset. Not in the BRD yet: the shapes are a proposal for the
 * backend team to confirm.
 */

import type { FacePose, FaceProfileStatus } from "@/lib/types";

import type { Id, IsoDateTime } from "./common";

/* ---------- GET /users/:id/face ---------- */

export interface FacePhotoDto {
  pose: FacePose;
  /** Private storage key; the response also carries a 5-minute signed link (as for selfies, SLF-04). */
  storage_key: string;
  url: string | null;
  captured_at: IsoDateTime;
}

export interface FaceProfileDto {
  user_id: Id;
  status: FaceProfileStatus;
  photos: FacePhotoDto[];
  enrolled_at: IsoDateTime | null;
  enrolled_by: { id: Id; full_name: string } | null;
  reenrol_reason: string | null;
  /** Set by the system when it wants new photos, e.g. "Photos are more than 12 months old". */
  attention_reason: string | null;
}

/* ---------- POST /users/:id/face/enrol | /users/:id/face/re-enrol ---------- */

/**
 * multipart/form-data: photo_front, photo_left, photo_right (JPEG / PNG, at most 5 MB each), and
 * `reason` (3-255 characters) on re-enrol. The server checks each photo (exactly one face, sharp,
 * well lit) and answers VALIDATION_ERROR with the failing field when one doesn't pass. Re-enrol
 * replaces all 3 photos.
 */
export interface FaceEnrolFields {
  photo_front: Blob;
  photo_left: Blob;
  photo_right: Blob;
  reason?: string;
}
export type FaceEnrolResponse = FaceProfileDto;

/* ---------- POST /users/:id/face/reset ---------- */

/** Deletes the face profile and its photos. Reason required (3-255 characters), saved in the audit log. */
export interface FaceResetRequest {
  reason: string;
}
export type FaceResetResponse = FaceProfileDto;
