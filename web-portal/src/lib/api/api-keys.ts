/**
 * API key payloads (Phase 3). Used by W19 Integrations: API keys, keys that payroll and HRMS systems
 * use to read attendance data. Super Admin only. Not in the BRD yet: the shapes are a proposal for
 * the backend team to confirm.
 */

import type { ApiKeyScope, ApiKeyStatus } from "@/lib/types";

import type { Id, IsoDateTime, ListQuery } from "./common";

/* ---------- GET /api-keys ---------- */

export interface ApiKeyListQuery extends ListQuery {
  status?: ApiKeyStatus;
}

/** The server keeps only a hash of the key; the list never contains the full key. */
export interface ApiKeyDto {
  id: Id;
  name: string;
  /** First characters of the key, e.g. "wt_live_3f9a". */
  prefix: string;
  scopes: ApiKeyScope[];
  /** EXPIRED is worked out by the server from expires_at. */
  status: ApiKeyStatus;
  created_at: IsoDateTime;
  created_by: { id: Id; full_name: string } | null;
  expires_at: IsoDateTime | null;
  last_used_at: IsoDateTime | null;
  revoked_at: IsoDateTime | null;
  revoked_by: { id: Id; full_name: string } | null;
  revoke_reason: string | null;
}

/* ---------- POST /api-keys ---------- */

/** Name 3-80 characters, unique among active keys; at least one scope; expiry in the future or null. */
export interface CreateApiKeyRequest {
  name: string;
  scopes: ApiKeyScope[];
  expires_at: IsoDateTime | null;
}

/** `key` is the full secret. It is returned only in this response and can't be read again. */
export interface CreateApiKeyResponse {
  api_key: ApiKeyDto;
  key: string;
}

/* ---------- POST /api-keys/:id/revoke ---------- */

/** Reason required (3-255 characters), saved in the audit log. Calls with the key fail at once. */
export interface RevokeApiKeyRequest {
  reason: string;
}
export type RevokeApiKeyResponse = ApiKeyDto;
