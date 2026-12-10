import type { WebhookEvent } from "@/lib/types";

/** Events a webhook can subscribe to, grouped for the tick-list. */
export const WEBHOOK_EVENT_GROUPS: { group: string; events: { value: WebhookEvent; hint: string }[] }[] = [
  {
    group: "Attendance",
    events: [
      { value: "punch.created", hint: "An employee checks in or out" },
      { value: "attendance.day_closed", hint: "A day's attendance is final (status, hours)" },
      { value: "regularization.approved", hint: "A check-in / check-out correction is approved" },
      { value: "overtime.approved", hint: "Overtime is approved" },
    ],
  },
  {
    group: "Leave",
    events: [
      { value: "leave.approved", hint: "A leave request is approved" },
      { value: "leave.rejected", hint: "A leave request is rejected" },
    ],
  },
  {
    group: "Employees and devices",
    events: [
      { value: "user.created", hint: "A new employee is added" },
      { value: "user.deactivated", hint: "An employee is deactivated" },
      { value: "device.approved", hint: "An employee's phone is approved" },
    ],
  },
];

export const WEBHOOK_EVENTS: WebhookEvent[] = WEBHOOK_EVENT_GROUPS.flatMap((g) => g.events.map((e) => e.value));

/** Masked secret, e.g. "whsec_7d2a••••••••". */
export const maskSecret = (prefix: string) => `${prefix}••••••••`;

/** "320 ms", "10 s". */
export const fmtDuration = (ms: number) => (ms >= 1000 ? `${Number((ms / 1000).toFixed(1))} s` : `${ms} ms`);

/** Host and path without the scheme, for tight table cells. */
export const shortUrl = (url: string) => url.replace(/^https?:\/\//, "");
