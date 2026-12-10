/**
 * API key payloads (Phase 3, BRD 10.3 INT-01, endpoint /api-clients). Keys that payroll and HRMS
 * systems use: `payroll:read` for GET /integrations/payroll, `hrms:write` for the HRMS joiners /
 * leavers file. The outside system sends the key in the X-Api-Key header. Super Admin only.
 */

import type { ApiKeyScope } from "@/lib/types";

import type { Id, IsoDateTime } from "./common";

/* ---------- GET /api-clients  (response { data: [...] }, not paged) ---------- */

/** The server keeps only a hash of the key; the list never contains the full key. */
export interface ApiKeyDto {
  id: Id;
  name: string;
  /** First 12 characters of the key, to recognise it in lists. */
  key_prefix: string;
  scopes: ApiKeyScope[];
  last_used_at: IsoDateTime | null;
  is_active: boolean;
  status: "ACTIVE" | "REVOKED";
  created_at: IsoDateTime;
}

/* ---------- POST /api-clients  (response { data }) ---------- */

/** Name 1-80 characters; scopes default to ["payroll:read"]. */
export interface CreateApiKeyRequest {
  name: string;
  scopes?: ApiKeyScope[];
}

/** `key` is the full secret, returned only in this response. */
export type CreateApiKeyResponse = ApiKeyDto & { key: string };

/* ---------- PATCH /api-clients/:id  (response { data }) ---------- */

/** Rename, or revoke with is_active: false (calls with the key fail at once). */
export interface UpdateApiKeyRequest {
  name?: string;
  is_active?: boolean;
}
export type UpdateApiKeyResponse = ApiKeyDto;
