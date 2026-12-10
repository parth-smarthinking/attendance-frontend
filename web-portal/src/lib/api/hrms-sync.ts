/**
 * HRMS sync payloads (Phase 3, BRD 10.4, W21). A Super Admin uploads the HR system's employee file
 * (or the HR system pushes it with an API key, or the nightly job picks it up from the inbox) and the
 * server creates, updates, deactivates and reactivates users from it. The backend lists these
 * endpoints but doesn't publish field schemas yet: the shapes below are a proposal for the backend
 * team to confirm.
 */

import type { HrmsRowResult, HrmsSyncSource, HrmsSyncStatus } from "@/lib/types";

import type { Id, IsoDateTime } from "./common";

/* ---------- GET /hrms-sync/template ---------- */

/** text/csv: the bulk-import columns plus `status` (ACTIVE / INACTIVE) and `date_of_leaving`. */
export type HrmsSyncTemplateResponse = Blob;

/* ---------- GET /hrms-sync/runs | GET /hrms-sync/runs/:id ---------- */

export interface HrmsSyncCountsDto {
  total_rows: number;
  created: number;
  updated: number;
  deactivated: number;
  reactivated: number;
  unchanged: number;
  errors: number;
}

export interface HrmsSyncRowDto {
  /** Line number in the file (the header is line 1). */
  row: number;
  employee_code: string;
  result: HrmsRowResult;
  message: string | null;
}

export interface HrmsSyncRunDto {
  id: Id;
  source: HrmsSyncSource;
  file_name: string;
  status: HrmsSyncStatus;
  started_at: IsoDateTime;
  finished_at: IsoDateTime | null;
  /** The admin who uploaded the file (UPLOAD only). */
  started_by: { id: Id; full_name: string } | null;
  counts: HrmsSyncCountsDto;
  /** Why the whole run failed (bad header, file too large…). Null when it completed. */
  error: string | null;
  /** Per-row results. Only in GET /hrms-sync/runs/:id and in the POST response. */
  rows?: HrmsSyncRowDto[];
}

/* ---------- POST /hrms-sync/runs ---------- */

/**
 * multipart/form-data: `file` (.csv, at most 5 MB and 2,000 rows). Runs the sync and answers with
 * the finished run, rows included. Admin and Super Admin accounts in the file are never changed.
 */
export interface HrmsSyncUploadFields {
  file: Blob;
}
export type HrmsSyncUploadResponse = HrmsSyncRunDto;

/* ---------- POST /integrations/hrms/files (X-Api-Key with the hrms:write scope) ---------- */

/** Same multipart body and response as POST /hrms-sync/runs; used by the HR system, not the portal. */
export type HrmsPushResponse = HrmsSyncRunDto;
