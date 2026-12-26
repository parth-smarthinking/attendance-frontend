"use client";

/**
 * Face enrolment (Face tab on the user detail page, BRD 10.3 /users/:id/face): status, enrol 3
 * photos, re-enrol, reset. Admin and Super Admin. The server checks the photos and keeps them
 * with an encrypted face signature until a reset.
 */

import { fromFaceProfile, type FaceProfileDto, type UserDetailDto } from "@/lib/api";
import type { FacePose, FaceProfile } from "@/lib/types";

import { adminApi as api } from "./session";

export const FACE_POSES: FacePose[] = ["FRONT", "LEFT", "RIGHT"];

export const getFaceProfile = async (userId: string): Promise<FaceProfile> =>
  fromFaceProfile(await api.get<FaceProfileDto>(`/users/${userId}/face`), userId);

/**
 * Enrol, or re-enrol (the same call replaces the face signature). `photos` holds each pose's image
 * as a data URL; they are sent in pose order as the 3 `photos` files.
 */
export async function enrolFace(userId: string, photos: Record<FacePose, string>): Promise<FaceProfile> {
  const form = new FormData();
  for (const [i, pose] of FACE_POSES.entries()) {
    const blob = await (await fetch(photos[pose])).blob();
    form.append("photos", blob, `photo-${i + 1}.${blob.type === "image/png" ? "png" : "jpg"}`);
  }
  return fromFaceProfile(await api.post<FaceProfileDto>(`/users/${userId}/face/enrol`, form), userId);
}

/** Deletes the face signature. The reason is saved in the audit log. */
export const resetFace = async (userId: string, reason: string): Promise<FaceProfile> =>
  fromFaceProfile(await api.post<FaceProfileDto>(`/users/${userId}/face/reset`, reason.trim() ? { reason: reason.trim() } : {}), userId);

/** Name of whoever enrolled the face (the status only carries their user id). */
export async function enrollerName(userId: string): Promise<string | null> {
  try {
    return (await api.get<UserDetailDto>(`/users/${userId}`)).full_name;
  } catch {
    return null;
  }
}
