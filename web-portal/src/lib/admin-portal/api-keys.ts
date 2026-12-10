"use client";

/**
 * W19 Integrations: API keys. Keys that payroll and HRMS systems use to read attendance data;
 * the full key is shown once, when created. Super Admin only.
 *
 * DUMMY DATA for now. Keys are written in the wire format (ApiKeyDto) and go through the same
 * mapper the real call will use. To connect the backend, replace the bodies marked "backend:"
 * with the call next to them.
 */

import { fromApiKey, type ApiKeyDto } from "@/lib/api";
import { TODAY } from "@/lib/mock-data";
import { addDays, istIso } from "@/lib/mock-utils";
import type { ApiKey, ApiKeyScope } from "@/lib/types";

type Actor = { id: string; name: string };

/** backend: (await adminApi.all<ApiKeyDto>("/api-keys")).map(fromApiKey) */
export async function listApiKeys(): Promise<ApiKey[]> {
  await latency();
  return store.map(withStatus).sort((a, b) => b.created_at.localeCompare(a.created_at)).map(fromApiKey);
}

/**
 * backend: const res = await adminApi.post<CreateApiKeyResponse>("/api-keys", { name, scopes, expires_at });
 *          return { apiKey: fromApiKey(res.api_key), key: res.key };
 * `key` is the full secret: show it once, never store it.
 */
export async function createApiKey(input: { name: string; scopes: ApiKeyScope[]; expiresAt: string | null }, by: Actor): Promise<{ apiKey: ApiKey; key: string }> {
  await latency(600);
  const name = input.name.trim();
  if (name.length < 3) throw new Error("Enter a name of at least 3 characters.");
  if (!input.scopes.length) throw new Error("Choose at least one permission.");
  if (input.expiresAt && Date.parse(input.expiresAt) <= Date.now()) throw new Error("The expiry date must be in the future.");
  if (store.some((k) => withStatus(k).status === "ACTIVE" && k.name.toLowerCase() === name.toLowerCase())) {
    throw new Error(`An active key named "${name}" already exists.`);
  }
  const key = `wt_live_${randomToken(32)}`;
  const dto: ApiKeyDto = {
    id: `key_${randomToken(8)}`,
    name,
    prefix: key.slice(0, 12),
    scopes: input.scopes,
    status: "ACTIVE",
    created_at: new Date().toISOString(),
    created_by: { id: by.id || "me", full_name: by.name || "You" },
    expires_at: input.expiresAt,
    last_used_at: null,
    revoked_at: null,
    revoked_by: null,
    revoke_reason: null,
  };
  store.push(dto);
  return { apiKey: fromApiKey(dto), key };
}

/** backend: fromApiKey(await adminApi.post<ApiKeyDto>(`/api-keys/${id}/revoke`, { reason })) */
export async function revokeApiKey(id: string, reason: string, by: Actor): Promise<ApiKey> {
  await latency();
  const k = store.find((x) => x.id === id);
  if (!k) throw new Error("This API key no longer exists.");
  if (withStatus(k).status !== "ACTIVE") throw new Error("Only active keys can be revoked.");
  if (reason.trim().length < 3) throw new Error("A reason is required to revoke (at least 3 characters).");
  k.status = "REVOKED";
  k.revoked_at = new Date().toISOString();
  k.revoked_by = { id: by.id || "me", full_name: by.name || "You" };
  k.revoke_reason = reason.trim();
  return fromApiKey(k);
}

/* ------------------------------- dummy data ------------------------------- */

const latency = (ms = 350) => new Promise((res) => setTimeout(res, ms));

/** The server works out EXPIRED from expires_at; the dummy does the same. */
const withStatus = (k: ApiKeyDto): ApiKeyDto =>
  k.status === "ACTIVE" && k.expires_at && Date.parse(k.expires_at) <= Date.now() ? { ...k, status: "EXPIRED" } : k;

function randomToken(n: number) {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

const SUPER = { id: "sa1", full_name: "Anil Mehta" };
const at = (daysAgo: number, hh: number, mm: number) => istIso(addDays(TODAY, -daysAgo), hh, mm);

const store: ApiKeyDto[] = [
  {
    id: "key_payroll",
    name: "Payroll – Tally",
    prefix: "wt_live_3f9a",
    scopes: ["ATTENDANCE_READ", "USERS_READ", "LEAVES_READ"],
    status: "ACTIVE",
    created_at: at(210, 11, 20),
    created_by: SUPER,
    expires_at: null,
    last_used_at: at(0, 6, 2),
    revoked_at: null,
    revoked_by: null,
    revoke_reason: null,
  },
  {
    id: "key_hrms",
    name: "HRMS – employee sync",
    prefix: "wt_live_8c21",
    scopes: ["USERS_READ", "ATTENDANCE_READ"],
    status: "ACTIVE",
    created_at: at(95, 15, 45),
    created_by: SUPER,
    expires_at: at(-270, 23, 59),
    last_used_at: at(1, 23, 30),
    revoked_at: null,
    revoked_by: null,
    revoke_reason: null,
  },
  {
    id: "key_bi",
    name: "Monthly reports – BI dashboard",
    prefix: "wt_live_d47e",
    scopes: ["REPORTS_READ"],
    status: "ACTIVE",
    created_at: at(12, 10, 5),
    created_by: { id: "sa2", full_name: "Kavita Rao" },
    expires_at: at(-20, 23, 59),
    last_used_at: null,
    revoked_at: null,
    revoked_by: null,
    revoke_reason: null,
  },
  {
    id: "key_contractor",
    name: "Contractor portal trial",
    prefix: "wt_live_51b0",
    scopes: ["ATTENDANCE_READ"],
    status: "ACTIVE",
    created_at: at(120, 12, 0),
    created_by: SUPER,
    expires_at: at(30, 23, 59),
    last_used_at: at(34, 9, 15),
    revoked_at: null,
    revoked_by: null,
    revoke_reason: null,
  },
  {
    id: "key_oldpayroll",
    name: "Old payroll export",
    prefix: "wt_live_a09c",
    scopes: ["ATTENDANCE_READ", "USERS_READ"],
    status: "REVOKED",
    created_at: at(400, 9, 30),
    created_by: SUPER,
    expires_at: null,
    last_used_at: at(215, 6, 0),
    revoked_at: at(208, 17, 40),
    revoked_by: SUPER,
    revoke_reason: "Replaced by the new Tally payroll key",
  },
];
