"use client";

/**
 * W21 HRMS sync (Super Admin): upload the HR system's employee file, see what the sync did, and the
 * history of every run (uploads, API pushes from the HR system, the nightly inbox pickup).
 * GET /hrms-sync/template, GET /hrms-sync/runs, GET /hrms-sync/runs/:id, POST /hrms-sync/runs.
 */

import { parseCsv } from "@/components/admin-portal/users/importCsv";
import { fromHrmsSyncRun, type HrmsSyncRunDto, type UserDetailDto } from "@/lib/api";
import type { HrmsSyncRun } from "@/lib/types";

import { downloadFile } from "./api";
import { adminApi as api } from "./session";

/** BRD 10.4 limits, checked in the browser before uploading (the server checks them again). */
export const HRMS_MAX_BYTES = 5 * 1024 * 1024;
export const HRMS_MAX_ROWS = 2000;

/** Every run, newest first (the server pages them; this reads all pages). */
export const listHrmsSyncRuns = async (): Promise<HrmsSyncRun[]> => (await api.all<HrmsSyncRunDto>("/hrms-sync/runs")).map((r) => fromHrmsSyncRun(r));

/** One run with its per-row results, plus the uploader's name for uploads. */
export async function getHrmsSyncRun(id: string): Promise<HrmsSyncRun> {
  const dto = await api.get<HrmsSyncRunDto>(`/hrms-sync/runs/${id}`);
  const name = dto.source === "UPLOAD" && dto.actor_id ? await userName(dto.actor_id) : null;
  return fromHrmsSyncRun(dto, name);
}

export const downloadHrmsTemplate = () => downloadFile("/hrms-sync/template", "hrms-sync-template.csv");

/**
 * Checks size and row count, then uploads; the server runs the sync at once and answers with the
 * finished run. A file it can't read comes back as a FAILED run, not an error.
 */
export async function uploadHrmsSyncFile(file: File, by: { name: string }): Promise<HrmsSyncRun> {
  if (file.size > HRMS_MAX_BYTES) throw new Error("The file is larger than 5 MB. Split it into smaller files.");
  const rows = parseCsv((await file.text()).replace(/^﻿/, "")).filter((r) => r.some((c) => c.trim())).length - 1;
  if (rows > HRMS_MAX_ROWS) throw new Error(`The file has ${rows.toLocaleString("en-IN")} rows. The limit is 2,000 rows per file.`);
  const form = new FormData();
  form.append("file", file, file.name);
  return fromHrmsSyncRun(await api.post<HrmsSyncRunDto>("/hrms-sync/runs", form), by.name);
}

async function userName(id: string): Promise<string | null> {
  try {
    return (await api.get<UserDetailDto>(`/users/${id}`)).full_name;
  } catch {
    return null;
  }
}
