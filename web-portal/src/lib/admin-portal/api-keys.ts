"use client";

/**
 * Integrations: API keys (BRD 10.3 INT-01, endpoint /api-clients). Keys that payroll and HRMS
 * systems use; the full key is shown once, when created. Super Admin only.
 */

import { fromApiKey, type ApiKeyDto, type CreateApiKeyResponse } from "@/lib/api";
import type { ApiKey, ApiKeyScope } from "@/lib/types";

import { adminApi as api } from "./session";

/** Active keys first, newest first (the server's order). */
export const listApiKeys = async (): Promise<ApiKey[]> => (await api.get<ApiKeyDto[]>("/api-clients")).map(fromApiKey);

/** `key` is the full secret: show it once, never store it. */
export async function createApiKey(input: { name: string; scopes: ApiKeyScope[] }): Promise<{ apiKey: ApiKey; key: string }> {
  const { key, ...dto } = await api.post<CreateApiKeyResponse>("/api-clients", { name: input.name.trim(), scopes: input.scopes });
  return { apiKey: fromApiKey(dto), key };
}

/** Revoke: the key stops working at once. */
export const revokeApiKey = async (id: string): Promise<ApiKey> => fromApiKey(await api.patch<ApiKeyDto>(`/api-clients/${id}`, { is_active: false }));
