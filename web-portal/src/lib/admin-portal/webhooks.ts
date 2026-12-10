"use client";

/**
 * W20 Integrations: Webhooks + delivery log. Outgoing event subscriptions, signing secret
 * (shown once, can be rotated), Send test, and the delivery history of each webhook.
 * Super Admin only.
 *
 * DUMMY DATA for now. Webhooks and deliveries are written in the wire format and go through the
 * same mappers the real calls will use. To connect the backend, replace the bodies marked
 * "backend:" with the call next to them.
 */

import { fromWebhook, fromWebhookDelivery, type WebhookDeliveryDto, type WebhookDto } from "@/lib/api";
import { sites, TODAY, users } from "@/lib/mock-data";
import { addDays, hash01, istIso } from "@/lib/mock-utils";
import type { Webhook, WebhookDelivery, WebhookEvent } from "@/lib/types";

type Actor = { id: string; name: string };
export type WebhookInput = { url: string; events: WebhookEvent[]; isActive: boolean };

/** backend: (await adminApi.all<WebhookDto>("/webhooks")).map(fromWebhook) */
export async function listWebhooks(): Promise<Webhook[]> {
  await latency();
  return hooks.map((h) => fromWebhook(withLast(h)));
}

/** backend: fromWebhook(await adminApi.get<WebhookDto>(`/webhooks/${id}`)) */
export async function getWebhook(id: string): Promise<Webhook | null> {
  await latency();
  const h = hooks.find((x) => x.id === id);
  return h ? fromWebhook(withLast(h)) : null;
}

/** backend: const res = await adminApi.post<CreateWebhookResponse>("/webhooks", toWebhookRequest(input)) */
export async function createWebhook(input: WebhookInput, by: Actor): Promise<{ webhook: Webhook; secret: string }> {
  await latency(500);
  validate(input, null);
  const secret = newSecret();
  const dto: WebhookDto = {
    id: `wh_${token(8)}`,
    url: input.url.trim(),
    events: input.events,
    is_active: input.isActive,
    secret_prefix: secret.slice(0, 10),
    created_at: new Date().toISOString(),
    created_by: { id: by.id || "me", full_name: by.name || "You" },
    last_delivery: null,
  };
  hooks.unshift(dto);
  deliveries.set(dto.id, []);
  health.set(dto.id, "ok");
  return { webhook: fromWebhook(dto), secret };
}

/** backend: fromWebhook(await adminApi.patch<WebhookDto>(`/webhooks/${id}`, body)) */
export async function updateWebhook(id: string, patch: Partial<WebhookInput>): Promise<Webhook> {
  await latency();
  const h = find(id);
  const next = { url: patch.url ?? h.url, events: patch.events ?? h.events, isActive: patch.isActive ?? h.is_active };
  validate(next, id);
  h.url = next.url.trim();
  h.events = next.events;
  h.is_active = next.isActive;
  return fromWebhook(withLast(h));
}

/** backend: await adminApi.delete(`/webhooks/${id}`) */
export async function deleteWebhook(id: string): Promise<void> {
  await latency();
  find(id);
  hooks = hooks.filter((h) => h.id !== id);
  deliveries.delete(id);
}

/** backend: await adminApi.post<RotateWebhookSecretResponse>(`/webhooks/${id}/rotate-secret`) */
export async function rotateWebhookSecret(id: string): Promise<{ webhook: Webhook; secret: string }> {
  await latency(500);
  const h = find(id);
  const secret = newSecret();
  h.secret_prefix = secret.slice(0, 10);
  return { webhook: fromWebhook(withLast(h)), secret };
}

/** backend: fromWebhookDelivery(await adminApi.post<WebhookDeliveryDto>(`/webhooks/${id}/test`)) */
export async function sendTestEvent(id: string): Promise<WebhookDelivery> {
  const h = find(id);
  const state = health.get(id) ?? "ok";
  const n = (testCount.get(id) ?? 0) + 1;
  testCount.set(id, n);
  const fails = state === "down" || (state === "flaky" && n % 2 === 0);
  await latency(fails && state === "down" ? 1800 : 700);
  const at = new Date().toISOString();
  const d = delivery(h, list(id).length + 1000 + n, "webhook.test", at, fails ? (state === "down" ? "TIMEOUT" : 500) : 200, 1);
  list(id).unshift(d);
  return fromWebhookDelivery(d);
}

/** backend: (await adminApi.all<WebhookDeliveryDto>(`/webhooks/${id}/deliveries`)).map(fromWebhookDelivery) */
export async function listDeliveries(id: string): Promise<WebhookDelivery[]> {
  await latency();
  find(id);
  return list(id).map(fromWebhookDelivery);
}

/* ------------------------------- dummy data ------------------------------- */

const latency = (ms = 350) => new Promise((res) => setTimeout(res, ms));

function find(id: string) {
  const h = hooks.find((x) => x.id === id);
  if (!h) throw new Error("This webhook no longer exists.");
  return h;
}

function validate(w: WebhookInput, id: string | null) {
  let url: URL;
  try {
    url = new URL(w.url.trim());
  } catch {
    throw new Error("Enter a full web address, e.g. https://payroll.example.com/hooks/worktrack");
  }
  if (url.protocol !== "https:") throw new Error("The address must start with https://");
  if (!w.events.length) throw new Error("Choose at least one event.");
  if (hooks.some((h) => h.id !== id && h.url.toLowerCase() === w.url.trim().toLowerCase())) throw new Error("A webhook with this address already exists.");
}

function token(n: number) {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => chars[b % chars.length]).join("");
}
const newSecret = () => `whsec_${token(32)}`;

/** Stable fake hex for signatures and ids. */
const hex = (seed: string, len: number) => {
  let out = "";
  for (let i = 0; out.length < len; i++) out += Math.floor(hash01(`${seed}:${i}`) * 0xffffffff).toString(16).padStart(8, "0");
  return out.slice(0, len);
};

const withLast = (h: WebhookDto): WebhookDto => {
  const d = list(h.id)[0];
  return { ...h, last_delivery: d ? { at: d.created_at, success: d.success, http_status: d.http_status } : null };
};

const SUPER = { id: "sa1", full_name: "Anil Mehta" };

let hooks: WebhookDto[] = [
  {
    id: "wh_payroll",
    url: "https://payroll.example.com/hooks/worktrack",
    events: ["punch.created", "attendance.day_closed", "regularization.approved", "overtime.approved"],
    is_active: true,
    secret_prefix: "whsec_7d2a",
    created_at: istIso(addDays(TODAY, -160), 12, 10),
    created_by: SUPER,
    last_delivery: null,
  },
  {
    id: "wh_hrms",
    url: "https://hrms.example.org/api/webhooks/attendance",
    events: ["user.created", "user.deactivated", "leave.approved", "leave.rejected"],
    is_active: true,
    secret_prefix: "whsec_c91f",
    created_at: istIso(addDays(TODAY, -74), 16, 30),
    created_by: { id: "sa2", full_name: "Kavita Rao" },
    last_delivery: null,
  },
  {
    id: "wh_security",
    url: "https://alerts.example.net/ingest/devices",
    events: ["device.approved"],
    is_active: false,
    secret_prefix: "whsec_04be",
    created_at: istIso(addDays(TODAY, -40), 11, 0),
    created_by: SUPER,
    last_delivery: null,
  },
];

/** How the receiving end behaves in the demo: healthy, failing now and then, or not answering. */
const health = new Map<string, "ok" | "flaky" | "down">([
  ["wh_payroll", "ok"],
  ["wh_hrms", "flaky"],
  ["wh_security", "down"],
]);
const testCount = new Map<string, number>();
const deliveries = new Map<string, WebhookDeliveryDto[]>();

function list(id: string) {
  let l = deliveries.get(id);
  if (!l) deliveries.set(id, (l = seedDeliveries(id)));
  return l;
}

type Outcome = 200 | 500 | 503 | 404 | "TIMEOUT";

/** About 6 deliveries a day for the last week, newest first. The paused hook stopped 3 days ago. */
function seedDeliveries(id: string): WebhookDeliveryDto[] {
  const h = hooks.find((x) => x.id === id);
  if (!h) return [];
  const state = health.get(id) ?? "ok";
  const out: WebhookDeliveryDto[] = [];
  const startHoursAgo = h.is_active ? 1 : 72;
  for (let i = 0; i < 42; i++) {
    const r = hash01(`d${i}:${id}:r`);
    const hoursAgo = startHoursAgo + i * 4 + Math.floor(r * 3);
    const at = new Date(Date.parse(istIso(TODAY, 18, 0)) - hoursAgo * 3_600_000).toISOString();
    const event = h.events[Math.floor(hash01(`e${i}:${id}:ev`) * h.events.length)];
    const failP = state === "ok" ? 0.03 : state === "flaky" ? 0.22 : 0.6;
    let outcome: Outcome = 200;
    if (r < failP) outcome = state === "down" ? (r < failP / 2 ? "TIMEOUT" : 503) : r < failP / 3 ? "TIMEOUT" : r < failP * 0.8 ? 500 : 404;
    const attempts = outcome === 200 ? (hash01(`a${i}:${id}:at`) < 0.1 ? 2 : 1) : 5;
    out.push(delivery(h, i, event, at, outcome, attempts));
  }
  return out;
}

function delivery(h: WebhookDto, i: number, event: WebhookEvent | "webhook.test", at: string, outcome: Outcome, attempts: number): WebhookDeliveryDto {
  const id = `dlv_${hex(`${h.id}:${i}:${at}`, 12)}`;
  const eventId = `evt_${hex(`${h.id}:evt:${i}:${at}`, 12)}`;
  const body = JSON.stringify({ id: eventId, event, created_at: at, data: sampleData(event, `${h.id}:${i}`, at) }, null, 2);
  const ts = String(Math.floor(Date.parse(at) / 1000));
  const ok = outcome === 200;
  const durationMs = outcome === "TIMEOUT" ? 10_000 : Math.round(80 + hash01(`${id}:ms`) * (ok ? 420 : 900));
  return {
    id,
    webhook_id: h.id,
    event,
    event_id: eventId,
    created_at: at,
    success: ok,
    http_status: outcome === "TIMEOUT" ? null : outcome,
    error: outcome === "TIMEOUT" ? "No response within 10 seconds" : ok ? null : `Receiver answered ${outcome}`,
    duration_ms: durationMs,
    attempts,
    request_headers: {
      "Content-Type": "application/json",
      "User-Agent": "WorkTrack-Webhooks/1.0",
      "X-WorkTrack-Event": event,
      "X-WorkTrack-Delivery": id,
      "X-WorkTrack-Timestamp": ts,
      "X-WorkTrack-Signature": `sha256=${hex(`${id}:sig`, 64)}`,
    },
    request_body: body,
    response_body:
      outcome === "TIMEOUT"
        ? null
        : ok
          ? JSON.stringify({ received: true })
          : outcome === 404
            ? JSON.stringify({ error: "Not Found", message: "No route for POST /api/webhooks/attendance" })
            : outcome === 503
              ? "<html><body><h1>503 Service Unavailable</h1></body></html>"
              : JSON.stringify({ error: "Internal Server Error" }),
  };
}

/** A believable `data` object for each event, from the demo users and sites. */
function sampleData(event: WebhookEvent | "webhook.test", seed: string, at: string) {
  const u = users[Math.floor(hash01(`${seed}:u`) * users.length)];
  const site = sites[Math.floor(hash01(`${seed}:s`) * sites.length)];
  const user = { id: u.id, employee_code: u.employeeCode, full_name: u.fullName };
  const date = new Date(Date.parse(at) + 330 * 60_000).toISOString().slice(0, 10);
  switch (event) {
    case "punch.created":
      return { user, punch_type: hash01(`${seed}:t`) < 0.5 ? "CHECK_IN" : "CHECK_OUT", punched_at: at, site: { id: site.id, name: site.name }, within_geofence: true };
    case "attendance.day_closed":
      return { user, date, status: "PRESENT", check_in_at: istIso(date, 9, 4), check_out_at: istIso(date, 18, 12), worked_minutes: 548 };
    case "regularization.approved":
      return { user, date: addDays(date, -1), type: "MISSED_CHECK_OUT", requested_out: "18:30", approved_by: "Neha Kulkarni" };
    case "leave.approved":
    case "leave.rejected":
      return { user, from: addDays(date, 3), to: addDays(date, 4), days: 2, half_day: false, decided_by: "Rohit Deshmukh" };
    case "overtime.approved":
      return { user, date, overtime_minutes: 95, approved_by: "Neha Kulkarni" };
    case "user.created":
    case "user.deactivated":
      return { user: { ...user, phone: u.phone, designation: u.designation, date_of_joining: u.dateOfJoining } };
    case "device.approved":
      return { user, device: { model: "Samsung Galaxy A15", platform: "ANDROID" }, approved_by: "Anil Mehta" };
    case "webhook.test":
      return { message: "This is a test event from WorkTrack. If you can see it, your webhook works." };
  }
}
