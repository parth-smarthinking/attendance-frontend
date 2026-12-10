import type { WebhookEvent } from "@/lib/types";

/** Events a webhook can subscribe to (BRD 10.3 INT-02). */
export const WEBHOOK_EVENT_LIST: { value: WebhookEvent; hint: string }[] = [
  { value: "punch.created", hint: "An employee checks in or out" },
  { value: "leave.approved", hint: "A leave request is approved" },
  { value: "alert.created", hint: "A new alert is raised (e.g. left the site, fake location)" },
];

export const WEBHOOK_EVENTS: WebhookEvent[] = WEBHOOK_EVENT_LIST.map((e) => e.value);

/** Host and path without the scheme, for tight table cells. */
export const shortUrl = (url: string) => url.replace(/^https?:\/\//, "");

/** Attempts per delivery before it counts as failed. */
export const MAX_DELIVERY_ATTEMPTS = 4;
