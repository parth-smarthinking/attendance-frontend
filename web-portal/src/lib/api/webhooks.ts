/**
 * Webhook payloads (Phase 3, BRD 10.3 INT-02). Outgoing event subscriptions, signing secret and
 * delivery history. Super Admin only.
 *
 * Each delivery is a POST with a JSON body and the headers X-Webhook-Id, X-Webhook-Event,
 * X-Webhook-Timestamp and X-Webhook-Signature (sha256= HMAC-SHA256 of "<timestamp>.<body>" with the
 * signing secret). A 2xx answer counts as delivered; otherwise it is tried again, 4 attempts in all.
 */

import type { WebhookDeliveryStatus, WebhookEvent } from "@/lib/types";

import type { Id, IsoDateTime, ListQuery } from "./common";

/* ---------- GET /webhooks  (response { data: [...] }, not paged) ---------- */

export interface WebhookDto {
  id: Id;
  url: string;
  events: WebhookEvent[];
  is_active: boolean;
  status: "ACTIVE" | "DISABLED";
  last_delivery_at: IsoDateTime | null;
  last_delivery_status: WebhookDeliveryStatus | null;
  /** Deliveries that failed all attempts. */
  failures: number;
  /** Deliveries still being tried. */
  pending: number;
  created_at: IsoDateTime;
}

/* ---------- POST /webhooks  (response { data }) ---------- */

/** URL (http or https, at most 500 characters) and at least one event. New webhooks are active. */
export interface CreateWebhookRequest {
  url: string;
  events: WebhookEvent[];
}
/** `secret` is the full signing secret, returned only here and when rotated. */
export type CreateWebhookResponse = WebhookDto & { secret: string };

/* ---------- PATCH /webhooks/:id  (response { data }) ---------- */

/** rotate_secret: true issues a new signing secret (returned once as `secret`); the old one stops working. */
export interface UpdateWebhookRequest {
  url?: string;
  events?: WebhookEvent[];
  is_active?: boolean;
  rotate_secret?: boolean;
}
export type UpdateWebhookResponse = WebhookDto & { secret?: string };

/* ---------- GET /webhooks/:id/deliveries (paged, newest first) ---------- */

export interface WebhookDeliveryListQuery extends ListQuery {
  status?: WebhookDeliveryStatus;
}

export interface WebhookDeliveryDto {
  id: Id;
  event: WebhookEvent;
  status: WebhookDeliveryStatus;
  attempts: number;
  /** HTTP status of the last attempt; null when there was no answer. */
  status_code: number | null;
  last_error: string | null;
  delivered_at: IsoDateTime | null;
  created_at: IsoDateTime;
  /** The JSON body that is sent. */
  payload: unknown;
}
