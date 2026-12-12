"use client";

/** Reported issues from the employee app (GET /issues, POST /issues/:id/status). */

import { adminApi as api } from "./session";

export type IssueStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED";
export type IssueCategory = "APP_PROBLEM" | "ATTENDANCE" | "LOCATION" | "DEVICE" | "OTHER";

export const ISSUE_CATEGORY_LABEL: Record<IssueCategory, string> = {
  APP_PROBLEM: "App problem",
  ATTENDANCE: "Attendance",
  LOCATION: "Location",
  DEVICE: "Phone / device",
  OTHER: "Other",
};

type Person = { id: string; full_name: string; employee_code: string; phone: string | null };
export interface IssueDto {
  id: string;
  user: Person;
  category: IssueCategory;
  description: string;
  status: IssueStatus;
  platform: string | null;
  device_model: string | null;
  os_version: string | null;
  app_version: string | null;
  admin_remark: string | null;
  handled_by: Person | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface IssueRow {
  id: string;
  user: { id: string; fullName: string; employeeCode: string; phone: string | null };
  category: IssueCategory;
  description: string;
  status: IssueStatus;
  device: string;
  appVersion: string | null;
  adminRemark: string | null;
  handledBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const toIssueRow = (i: IssueDto): IssueRow => ({
  id: i.id,
  user: { id: i.user.id, fullName: i.user.full_name, employeeCode: i.user.employee_code, phone: i.user.phone },
  category: i.category,
  description: i.description,
  status: i.status,
  device: [i.device_model, i.platform && i.os_version ? `${i.platform === "IOS" ? "iOS" : i.platform === "ANDROID" ? "Android" : i.platform} ${i.os_version}` : i.platform]
    .filter(Boolean).join(" · "),
  appVersion: i.app_version,
  adminRemark: i.admin_remark,
  handledBy: i.handled_by?.full_name ?? null,
  resolvedAt: i.resolved_at,
  createdAt: i.created_at,
  updatedAt: i.updated_at,
});

/** Reports from the people the signed-in admin oversees, newest first. */
export const listIssues = async () => (await api.all<IssueDto>("/issues")).map(toIssueRow);

/** Open reports, for the top-bar bell. */
export async function openIssuesSummary(limit = 3) {
  const res = await api.page<IssueDto>("/issues", { status: "OPEN", page: 1, limit });
  return { total: res.meta.total, latest: res.data.map(toIssueRow) };
}

/** A remark is required to resolve; the employee sees it. */
export async function updateIssueStatus(id: string, status: IssueStatus, remark: string) {
  const text = remark.trim();
  return toIssueRow(await api.post<IssueDto>(`/issues/${id}/status`, { status, ...(text ? { remark: text } : {}) }));
}
