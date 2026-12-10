/**
 * HRMS sync payloads (Phase 3, BRD 10.4 W21, INT-03). The HR system's joiners / leavers file, in the
 * bulk-import CSV format plus `status` (ACTIVE / INACTIVE) and `date_of_leaving` (YYYY-MM-DD; on or
 * before today deactivates). Files arrive by upload (Super Admin), by API (X-Api-Key with scope
 * hrms:write) or from the storage inbox `hrms/inbox/` (nightly at 01:30). Admin and Super Admin
 * accounts are never changed. Every file becomes one run.
 */

import type { HrmsSyncSource, HrmsSyncStatus } from "@/lib/types";

import type { Id, IsoDateTime } from "./common";

/* ---------- GET /hrms-sync/template ---------- */

/** text/csv attachment, hrms-sync-template.csv. */
export type HrmsSyncTemplateResponse = Blob;

/* ---------- GET /hrms-sync/runs (paged) | GET /hrms-sync/runs/:id ---------- */

/** Row results are spelled in title case by the server. */
export type HrmsRowResultDto = "Created" | "Updated" | "Deactivated" | "Reactivated" | "Unchanged" | "Error";

export interface HrmsSyncRowDto {
  /** Line number in the file (the header is line 1). */
  row: number;
  employee_code: string;
  result: HrmsRowResultDto;
  message: string | null;
}

export interface HrmsSyncRunDto {
  id: Id;
  source: HrmsSyncSource;
  file_name: string;
  status: HrmsSyncStatus;
  created: number;
  updated: number;
  deactivated: number;
  reactivated: number;
  errors: number;
  total_rows: number;
  /** Why the whole file failed (bad CSV, too many rows…). Null when it completed. */
  error_message: string | null;
  /** The Super Admin the run acted as (uploader, API key creator, or the first Super Admin for the inbox). */
  actor_id: Id | null;
  /** Set for files pushed with an API key. */
  api_client_id: Id | null;
  started_at: IsoDateTime;
  finished_at: IsoDateTime | null;
  /** Per-row results: only in GET /hrms-sync/runs/:id and in the POST response. */
  results?: HrmsSyncRowDto[] | null;
}

/* ---------- POST /hrms-sync/runs ---------- */

/**
 * multipart/form-data, field `file` (CSV, at most 5 MB and 2,000 rows). Runs at once and answers
 * with the finished run, rows included. A file that can't be read still answers 200 with a FAILED
 * run (error_message says why).
 */
export interface HrmsSyncUploadFields {
  file: Blob;
}
export type HrmsSyncUploadResponse = HrmsSyncRunDto;

/* ---------- POST /integrations/hrms/files (X-Api-Key with the hrms:write scope) ---------- */

/** Same multipart body and response as POST /hrms-sync/runs; used by the HR system, not the portal. */
export type HrmsPushResponse = HrmsSyncRunDto;
