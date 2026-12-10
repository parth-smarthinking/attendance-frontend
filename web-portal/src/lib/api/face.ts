/**
 * Face enrolment payloads (Phase 3, BRD 10.3 FACE-01). Used by the Face tab on the user detail page.
 * Admin and Super Admin.
 *
 * The server never keeps the 3 reference photos: it checks them (exactly one face, a live person,
 * the same person in all 3), stores only an encrypted face signature, and discards the images.
 */

import type { Id, IsoDateTime } from "./common";

/** RESET = the profile was deleted; NOT_ENROLLED = there never was one. */
export type FaceProfileStatusDto = "NOT_ENROLLED" | "PENDING" | "ACTIVE" | "RESET";

/* ---------- GET /users/:id/face  (response { data }) ---------- */

export interface FaceProfileDto {
  status: FaceProfileStatusDto;
  model_version: string | null;
  /** User id of whoever enrolled the face. */
  enrolled_by: Id | null;
  enrolled_at: IsoDateTime | null;
  updated_at: IsoDateTime | null;
}

/* ---------- POST /users/:id/face/enrol  (response { data }) ---------- */

/**
 * multipart/form-data with exactly 3 files in the `photos` field (JPEG / PNG, at most 5 MB each) and
 * no other fields. Enrolling again replaces the face signature (re-enrol). Errors: VALIDATION_ERROR
 * ("No face was found in photo 2", "…more than one face", "…not the same person"), LIVENESS_FAILED,
 * SERVICE_UNAVAILABLE when face recognition isn't set up on the server.
 */
export type FaceEnrolResponse = FaceProfileDto;

/* ---------- POST /users/:id/face/reset  (response { data }) ---------- */

/** Reason optional (1-500 characters), saved in the audit log. */
export interface FaceResetRequest {
  reason?: string;
}
export type FaceResetResponse = FaceProfileDto;
