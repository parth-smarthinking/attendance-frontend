import type { DataResponse, FaceChallenge, FaceStart, FaceVerification } from '@/types/api';

import { api } from './client';
import type { UploadFile } from './endpoints';
import { toApiError } from './errors';

/**
 * Face verification (attendance-backend src/modules/face/README.md): 3 guided photos, one per step.
 * Before the OTP of a first sign-in on this phone (/auth/face), or later on the signed-in account (/me/face).
 */

const multipart = { headers: { 'Content-Type': 'multipart/form-data' }, transformRequest: (d: unknown) => d, timeout: 60_000 };

function photosForm(challengeId: string, photos: UploadFile[]) {
  const form = new FormData();
  form.append('challenge_id', challengeId);
  // The camera saves the photos as others see the person (CameraView without `mirror`).
  form.append('mirrored', 'false');
  for (const p of photos) form.append('photos', p as unknown as Blob);
  return form;
}

/** What comes after the phone number. phone: 10 digits; the server adds +91. */
export async function startSignInFace(phone: string): Promise<FaceStart> {
  try {
    const res = await api.post<DataResponse<FaceStart>>('/auth/face/start', { phone: `+91${phone}` });
    return res.data.data;
  } catch (e) {
    // A server from before the face step has no such address: go on with the OTP.
    if (toApiError(e).status === 404) return { step: 'OTP' };
    throw e;
  }
}

export async function submitSignInFace(phone: string, challengeId: string, photos: UploadFile[]) {
  const form = photosForm(challengeId, photos);
  form.append('phone', `+91${phone}`);
  await api.post('/auth/face/verify', form, multipart);
}

export const startMyFace = async () => (await api.post<DataResponse<FaceChallenge>>('/me/face/start')).data.data;

export const submitMyFace = async (challengeId: string, photos: UploadFile[]) =>
  (await api.post<DataResponse<FaceVerification>>('/me/face', photosForm(challengeId, photos), multipart)).data.data;
