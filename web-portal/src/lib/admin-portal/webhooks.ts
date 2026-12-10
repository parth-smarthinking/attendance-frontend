"use client";

/**
 * Integrations: Webhooks + delivery log (BRD 10.3 INT-02). Outgoing event subscriptions, signing
 * secret (shown once, can be rotated), pause / resume, and the delivery history of each webhook.
 * Super Admin only.
 */

import {
  fromWebhook,
  fromWebhookDelivery,
  type CreateWebhookResponse,
  type UpdateWebhookRequest,
  type UpdateWebhookResponse,
  type WebhookDeliveryDto,
  type WebhookDto,
} from "@/lib/api";
import type { Webhook, WebhookDelivery, WebhookDeliveryStatus, WebhookEvent } from "@/lib/types";

import { adminApi as api } from "./session";

export type WebhookInput = { url: string; events: WebhookEvent[]; isActive: boolean };

export const listWebhooks = async (): Promise<Webhook[]> => (await api.get<WebhookDto[]>("/webhooks")).map(fromWebhook);

/** There is no single-webhook endpoint, so this reads the list. */
export async function getWebhook(id: string): Promise<Webhook | null> {
  return (await listWebhooks()).find((w) => w.id === id) ?? null;
}

/** New webhooks start active; a paused one is paused right after it is created. */
export async function createWebhook(input: WebhookInput): Promise<{ webhook: Webhook; secret: string }> {
  const { secret, ...dto } = await api.post<CreateWebhookResponse>("/webhooks", { url: input.url.trim(), events: input.events });
  const webhook = input.isActive ? fromWebhook(dto) : fromWebhook(await api.patch<WebhookDto>(`/webhooks/${dto.id}`, { is_active: false }));
  return { webhook, secret };
}

export async function updateWebhook(id: string, patch: Partial<WebhookInput>): Promise<Webhook> {
  const body: UpdateWebhookRequest = {};
  if (patch.url !== undefined) body.url = patch.url.trim();
  if (patch.events !== undefined) body.events = patch.events;
  if (patch.isActive !== undefined) body.is_active = patch.isActive;
  return fromWebhook(await api.patch<WebhookDto>(`/webhooks/${id}`, body));
}

/** Issues a new signing secret (returned once); the old one stops working. */
export async function rotateWebhookSecret(id: string): Promise<{ webhook: Webhook; secret: string }> {
  const { secret, ...dto } = await api.patch<UpdateWebhookResponse>(`/webhooks/${id}`, { rotate_secret: true });
  if (!secret) throw new Error("The server didn't return a new secret. Try again.");
  return { webhook: fromWebhook(dto), secret };
}

/** One page of a webhook's deliveries, newest first. */
export async function listDeliveries(id: string, q: { page: number; limit: number; status?: WebhookDeliveryStatus }): Promise<{ rows: WebhookDelivery[]; total: number }> {
  const res = await api.page<WebhookDeliveryDto>(`/webhooks/${id}/deliveries`, { page: q.page, limit: q.limit, status: q.status });
  return { rows: res.data.map(fromWebhookDelivery), total: res.meta.total };
}
