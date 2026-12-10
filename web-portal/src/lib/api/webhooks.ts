/**
 * Webhook payloads (Phase 3). Used by W20 Integrations: Webhooks + delivery log: outgoing event
 * subscriptions, signing secret, delivery history. Super Admin only. Not in the BRD yet: the
 * shapes are a proposal for the backend team to confirm.
 *
 * Each delivery is a POST with a JSON body { id, event, created_at, data } and the headers
 * X-WorkTrack-Event, X-WorkTrack-Delivery and X-WorkTrack-Signature (sha256 HMAC of
 * "<timestamp>.<body>" with the signing secret). Any 2xx answer within 10 seconds counts as
 * delivered; otherwise it is retried up to 5 attempts in all.
 */

import type { WebhookEvent } from "@/lib/types";

import type { Id, IsoDateTime, ListQuery } from "./common";

/* ---------- GET /webhooks, GET /webhooks/:id ---------- */

export interface WebhookDto {
  id: Id;
  url: string;
  events: WebhookEvent[];
  is_active: boolean;
  secret_prefix: string;
  created_at: IsoDateTime;
  created_by: { id: Id; full_name: string } | null;
  last_delivery: { at: IsoDateTime; success: boolean; http_status: number | null } | null;
}

/* ---------- POST /webhooks, PATCH /webhooks/:id ---------- */

/** URL must be https and unique; at least one event. */
export interface WebhookRequest {
  url: string;
  events: WebhookEvent[];
  is_active: boolean;
}
export type UpdateWebhookRequest = Partial<WebhookRequest>;

/** `secret` is the full signing secret, returned only here and by rotate-secret. */
export interface WebhookWithSecretResponse {
  webhook: WebhookDto;
  secret: string;
}
export type CreateWebhookResponse = WebhookWithSecretResponse;

/* ---------- POST /webhooks/:id/rotate-secret ---------- */

/** The old secret stops working at once. */
export type RotateWebhookSecretResponse = WebhookWithSecretResponse;

/* ---------- DELETE /webhooks/:id ---------- */
/* Deletes the webhook and its delivery history. */

/* ---------- GET /webhooks/:id/deliveries ---------- */

export interface WebhookDeliveryListQuery extends ListQuery {
  success?: boolean;
  event?: WebhookEvent | "webhook.test";
}

export interface WebhookDeliveryDto {
  id: Id;
  webhook_id: Id;
  event: WebhookEvent | "webhook.test";
  event_id: Id;
  created_at: IsoDateTime;
  success: boolean;
  http_status: number | null;
  error: string | null;
  duration_ms: number;
  attempts: number;
  request_headers: Record<string, string>;
  request_body: string;
  /** Cut to the first 4 KB. */
  response_body: string | null;
}

/* ---------- POST /webhooks/:id/test ---------- */

/** Sends a "webhook.test" event at once (even when the webhook is paused) and returns the delivery. */
export type SendTestWebhookResponse = WebhookDeliveryDto;
