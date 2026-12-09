import type { Tone } from "@/components/shared/ui";
import type { AuditLog } from "@/lib/types";

/** Badge tone per audit action. */
export function actionTone(action: string): Tone {
  if (action === "CREATE" || action.startsWith("APPROVE")) return "green";
  if (action === "DELETE" || action.startsWith("REVOKE") || action.startsWith("REJECT") || action.endsWith("_FAILED")) return "red";
  if (action === "UPDATE") return "blue";
  if (action.startsWith("EDIT")) return "amber";
  if (action.startsWith("IMPORT")) return "navy";
  return "grey";
}

/** Bar colour per tone, matching the design tokens. */
export const TONE_COLOR: Record<Tone, string> = {
  green: "#16a477",
  amber: "#e9a23b",
  orange: "#ea7a2e",
  red: "#d94b55",
  purple: "#7c5cd6",
  grey: "#8a94a6",
  blue: "#2864c5",
  navy: "#173b75",
};

/** Link to the entity's page when one exists in the portal. */
export function entityHref(log: AuditLog): string | null {
  if (log.entityId === "unknown" || log.entityId === "bulk") return null;
  if (log.entityType === "attendance_day") return `/attendance/${log.entityId}`;
  if (log.entityType === "user") return `/users/${log.entityId}`;
  if (log.entityType === "site") return `/sites/${log.entityId}`;
  return null;
}

export type AuditRange = "24h" | "7d" | "30d" | "all";

export const RANGE_OPTIONS: { value: AuditRange; label: string }[] = [
  { value: "24h", label: "Last 24h" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "all", label: "All time" },
];

const RANGE_MS: Record<AuditRange, number> = { "24h": 864e5, "7d": 7 * 864e5, "30d": 30 * 864e5, all: Infinity };

/** Range check relative to the end of the demo "today" (never Date.now()). */
export function inRange(createdAt: string, range: AuditRange, refEnd: number) {
  return refEnd - Date.parse(createdAt) <= RANGE_MS[range];
}

/** Keys that changed between before and after. */
export function changedKeys(log: AuditLog) {
  const keys = new Set([...Object.keys(log.before ?? {}), ...Object.keys(log.after ?? {})]);
  return [...keys].filter((k) => JSON.stringify(log.before?.[k]) !== JSON.stringify(log.after?.[k]));
}

export const fmtValue = (v: unknown) => (v === undefined ? "—" : v === null ? "null" : typeof v === "string" ? v : JSON.stringify(v));
