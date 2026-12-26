"use client";

/** Face photos employees sent for approval (GET /face-verifications, POST /face-verifications/:id/approve | reject). */

import { adminApi as api } from "./session";

export type FaceReviewStatus = "PENDING" | "ACTIVE" | "REJECTED";
/** UNREVIEWED: registered from a first check-in selfie before approvals existed; works until an admin decides. */
export type FaceQueue = FaceReviewStatus | "UNREVIEWED";

interface FaceVerificationDto {
  id: string;
  status: FaceReviewStatus | "RESET";
  user: { id: string; full_name: string; employee_code: string; department: { id: string; name: string } | null };
  submitted_at: string;
  review_due_at: string | null;
  is_overdue: boolean;
  liveness_score: number | null;
  photo_urls: string[];
  reviewed_by: { id: string; full_name: string } | null;
  reviewed_at: string | null;
  remark: string | null;
}

export interface FaceVerificationRow {
  id: string;
  status: FaceVerificationDto["status"];
  user: { id: string; fullName: string; employeeCode: string; department: string | null };
  submittedAt: string;
  reviewDueAt: string | null;
  isOverdue: boolean;
  /** 0..1; low can mean a photo of a photo. Only a hint. */
  livenessScore: number | null;
  /** Signed links that work for a few minutes. */
  photoUrls: string[];
  reviewedBy: string | null;
  reviewedAt: string | null;
  remark: string | null;
}

const toRow = (f: FaceVerificationDto): FaceVerificationRow => ({
  id: f.id,
  status: f.status,
  user: { id: f.user.id, fullName: f.user.full_name, employeeCode: f.user.employee_code, department: f.user.department?.name ?? null },
  submittedAt: f.submitted_at,
  reviewDueAt: f.review_due_at,
  isOverdue: f.is_overdue,
  livenessScore: f.liveness_score,
  photoUrls: f.photo_urls,
  reviewedBy: f.reviewed_by?.full_name ?? null,
  reviewedAt: f.reviewed_at,
  remark: f.remark,
});

const queueQuery = (q: FaceQueue) => (q === "UNREVIEWED" ? { unreviewed: true } : { status: q });

/** One page of a queue, oldest first. */
export async function listFaceVerifications(queue: FaceQueue, query: { page: number; limit: number; search?: string }) {
  const res = await api.page<FaceVerificationDto>("/face-verifications", { ...queueQuery(queue), ...query });
  return { total: res.meta.total, rows: res.data.map(toRow) };
}

/** Photos waiting for a decision, for the top-bar bell. */
export async function pendingFacesSummary(limit = 3) {
  const { total, rows } = await listFaceVerifications("PENDING", { page: 1, limit });
  return { total, latest: rows };
}

export const approveFace = (id: string) => api.post<FaceVerificationDto>(`/face-verifications/${id}/approve`, {});

/** The remark is required: it tells the person what to fix. */
export const rejectFace = (id: string, remark: string) => api.post<FaceVerificationDto>(`/face-verifications/${id}/reject`, { remark: remark.trim() });
