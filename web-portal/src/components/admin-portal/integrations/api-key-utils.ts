import type { ApiKeyScope } from "@/lib/types";

/** Permissions a key can have, in display order. All are read-only. */
export const API_KEY_SCOPES: { value: ApiKeyScope; label: string; hint: string }[] = [
  { value: "ATTENDANCE_READ", label: "Read attendance", hint: "Daily attendance, check-in / check-out times, worked hours" },
  { value: "USERS_READ", label: "Read employees", hint: "Employee code, name, department, site, status" },
  { value: "LEAVES_READ", label: "Read leaves", hint: "Approved leave and leave balances" },
  { value: "REPORTS_READ", label: "Read reports", hint: "Muster roll, payroll and late reports" },
];

export const scopeLabel = (s: ApiKeyScope) => API_KEY_SCOPES.find((x) => x.value === s)?.label ?? s;

/** Masked key for tables, e.g. "wt_live_3f9a••••••••". */
export const maskKey = (prefix: string) => `${prefix}••••••••`;

/** Days from now until an ISO time (negative when past). */
export const daysUntil = (iso: string) => Math.ceil((Date.parse(iso) - Date.now()) / 86_400_000);
