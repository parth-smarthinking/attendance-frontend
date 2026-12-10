"use client";

/**
 * W18 Face enrolment (Face tab on the user detail page): face profile status, enrol 3 photos,
 * re-enrol, reset.
 *
 * DUMMY DATA for now. Profiles are written in the wire format (FaceProfileDto) and go through the
 * same mapper the real call will use. To connect the backend, replace the bodies marked
 * "backend:" with the call next to them.
 */

import { fromFaceProfile, type FacePhotoDto, type FaceProfileDto } from "@/lib/api";
import { TODAY } from "@/lib/mock-data";
import { addDays, hash01, istIso } from "@/lib/mock-utils";
import type { FacePose, FaceProfile } from "@/lib/types";

export const FACE_POSES: FacePose[] = ["FRONT", "LEFT", "RIGHT"];

type Actor = { id: string; name: string };

/** backend: fromFaceProfile(await adminApi.get<FaceProfileDto>(`/users/${userId}/face`)) */
export async function getFaceProfile(userId: string): Promise<FaceProfile> {
  await latency();
  return fromFaceProfile(profileOf(userId));
}

/**
 * First enrolment. backend: POST /users/:id/face/enrol (multipart photo_front, photo_left, photo_right).
 * `photos` holds the image for each pose; the dummy keeps the data URL so the tab can show it.
 */
export async function enrolFace(userId: string, photos: Record<FacePose, string>, by: Actor): Promise<FaceProfile> {
  await latency(900);
  const p = profileOf(userId);
  if (p.status !== "NOT_ENROLLED") throw new Error("This employee is already enrolled. Use Re-enrol to replace the photos.");
  save(userId, photos, by, null);
  return fromFaceProfile(profileOf(userId));
}

/** Replaces all 3 photos. backend: POST /users/:id/face/re-enrol (multipart, plus `reason`). */
export async function reenrolFace(userId: string, photos: Record<FacePose, string>, reason: string, by: Actor): Promise<FaceProfile> {
  await latency(900);
  const p = profileOf(userId);
  if (p.status === "NOT_ENROLLED") throw new Error("This employee isn't enrolled yet. Use Enrol face instead.");
  if (reason.trim().length < 3) throw new Error("A reason is required to re-enrol (at least 3 characters).");
  save(userId, photos, by, reason.trim());
  return fromFaceProfile(profileOf(userId));
}

/** Deletes the profile and its photos. backend: POST /users/:id/face/reset { reason } */
export async function resetFace(userId: string, reason: string): Promise<FaceProfile> {
  await latency();
  const p = profileOf(userId);
  if (p.status === "NOT_ENROLLED") throw new Error("There is no face profile to reset.");
  if (reason.trim().length < 3) throw new Error("A reason is required to reset (at least 3 characters).");
  store.set(userId, empty(userId));
  return fromFaceProfile(profileOf(userId));
}

/* ------------------------------- dummy data ------------------------------- */

const latency = (ms = 350) => new Promise((res) => setTimeout(res, ms));

const store = new Map<string, FaceProfileDto>();

const ENROLLERS = [
  { id: "a1", full_name: "Neha Kulkarni" },
  { id: "a2", full_name: "Rohit Deshmukh" },
  { id: "a3", full_name: "Sana Shaikh" },
];

const ATTENTION = [
  "Photos are more than 12 months old",
  "The face didn't match on 4 of the last 10 check-ins",
];

const empty = (userId: string): FaceProfileDto => ({
  user_id: userId,
  status: "NOT_ENROLLED",
  photos: [],
  enrolled_at: null,
  enrolled_by: null,
  reenrol_reason: null,
  attention_reason: null,
});

/**
 * Users come from the real backend, so the dummy profile is derived from the user id: about half
 * enrolled, a few needing re-enrolment, the rest not enrolled. Same id, same profile.
 */
function seed(userId: string): FaceProfileDto {
  const h = hash01(`face:${userId}`);
  if (h < 0.3) return empty(userId);
  const needs = h > 0.82;
  const daysAgo = needs && h > 0.91 ? 380 + Math.floor(h * 60) : 20 + Math.floor(hash01(`face-age:${userId}`) * 240);
  const date = addDays(TODAY, -daysAgo);
  const at = istIso(date, 10 + Math.floor(h * 6), Math.floor(hash01(`face-min:${userId}`) * 59));
  return {
    user_id: userId,
    status: needs ? "NEEDS_REENROLMENT" : "ENROLLED",
    photos: FACE_POSES.map((pose, i) => ({ pose, storage_key: `faces/${userId}/${pose.toLowerCase()}.jpg`, url: null, captured_at: istIso(date, 10, i) })),
    enrolled_at: at,
    enrolled_by: ENROLLERS[Math.floor(h * 100) % ENROLLERS.length],
    reenrol_reason: null,
    attention_reason: needs ? ATTENTION[h > 0.91 ? 0 : 1] : null,
  };
}

function profileOf(userId: string) {
  let p = store.get(userId);
  if (!p) store.set(userId, (p = seed(userId)));
  return p;
}

function save(userId: string, photos: Record<FacePose, string>, by: Actor, reason: string | null) {
  const now = new Date().toISOString();
  const list: FacePhotoDto[] = FACE_POSES.map((pose) => ({ pose, storage_key: `faces/${userId}/${pose.toLowerCase()}.jpg`, url: photos[pose], captured_at: now }));
  store.set(userId, {
    user_id: userId,
    status: "ENROLLED",
    photos: list,
    enrolled_at: now,
    enrolled_by: { id: by.id || "me", full_name: by.name || "You" },
    reenrol_reason: reason,
    attention_reason: null,
  });
}
