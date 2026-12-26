"use client";

/**
 * Employee face verification (attendance-backend src/modules/face/README.md): 3 guided photos, one per step.
 * Before the OTP of a first sign-in in this browser (/auth/face), or on the signed-in account (/me/face).
 */

import { isApiError, type FaceChallengeDto, type FaceStartDto, type FaceVerificationStatusDto } from "@/lib/api";

import { employeeApi } from "./auth";

function photosForm(challengeId: string, photos: Blob[]) {
  const form = new FormData();
  form.append("challenge_id", challengeId);
  form.append("mirrored", "false"); // GuidedFaceCapture saves the photos unmirrored
  photos.forEach((p, i) => form.append("photos", p, `photo-${i + 1}.jpg`));
  return form;
}

/** What comes after the phone number: the face steps, or the OTP at once. */
export async function startSignInFace(phone: string): Promise<FaceStartDto> {
  try {
    return await employeeApi.post<FaceStartDto>("/auth/face/start", { phone }, { auth: false });
  } catch (e) {
    // A server from before the face step has no such address: go on with the OTP.
    if (isApiError(e) && e.status === 404) return { step: "OTP" };
    throw e;
  }
}

export async function submitSignInFace(phone: string, challengeId: string, photos: Blob[]): Promise<void> {
  const form = photosForm(challengeId, photos);
  form.append("phone", phone);
  await employeeApi.post("/auth/face/verify", form, { auth: false });
}

export const startMyFace = () => employeeApi.post<FaceChallengeDto>("/me/face/start");

export const submitMyFace = (challengeId: string, photos: Blob[]) =>
  employeeApi.post<FaceVerificationStatusDto>("/me/face", photosForm(challengeId, photos));
