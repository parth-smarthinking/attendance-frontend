/**
 * Face enrolment payloads (Phase 3, BRD 10.3 FACE-01). Used by the Face tab on the user detail page.
 * Admin and Super Admin.
 *
 * The server checks the 3 photos (exactly one face, a live person, the same person in all 3) and keeps them
 * with an encrypted face signature. They are deleted when the face is rejected or reset.
 */

import type { Id, IsoDateTime } from "./common";

/** PENDING / REJECTED: photos the employee sent. RESET = the profile was deleted; NOT_ENROLLED = there never was one. */
export type FaceProfileStatusDto = "NOT_ENROLLED" | "PENDING" | "ACTIVE" | "REJECTED" | "RESET";

/* ---------- GET /users/:id/face  (response { data }) ---------- */

export interface FaceProfileDto {
  status: FaceProfileStatusDto;
  model_version: string | null;
  /** User id of whoever enrolled the face. */
  enrolled_by: Id | null;
  enrolled_at: IsoDateTime | null;
  updated_at: IsoDateTime | null;
  /** Why an admin rejected the photos. Missing on older servers. */
  remark?: string | null;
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

/* ---------- Guided photos from the employee: /auth/face/*, /me/face ---------- */

/** One photo each. Left and right are the person's own. */
export type FaceStep = "CENTER" | "LEFT" | "RIGHT";

/** The photos to take, in this order. A refused photo can be taken again with the same challenge. */
export interface FaceChallengeDto {
  challenge_id: Id;
  steps: FaceStep[];
  expires_in: number;
}

/** POST /auth/face/start: OTP = no face step needed in this browser. */
export type FaceStartDto = { step: "OTP" } | ({ step: "FACE" } & FaceChallengeDto);

/** Only an ACTIVE (approved) face can check in while `required`. */
export interface FaceVerificationStatusDto {
  required: boolean;
  status: FaceProfileStatusDto;
  can_submit: boolean;
  remark: string | null;
}
