import type { ApiKeyScope } from "@/lib/types";

/** Permissions a key can have, in display order (BRD 10.3 INT-01 / INT-03). */
export const API_KEY_SCOPES: { value: ApiKeyScope; label: string; hint: string }[] = [
  { value: "payroll:read", label: "Read payroll", hint: "Monthly payroll summary (worked days, leave, overtime) for payroll software" },
  { value: "hrms:write", label: "Send HRMS file", hint: "The HR system uploads joiners / leavers to create and deactivate employees" },
];

export const scopeLabel = (s: ApiKeyScope) => API_KEY_SCOPES.find((x) => x.value === s)?.label ?? s;

/** Masked key for tables, e.g. "wt_live_3f9a••••••••". */
export const maskKey = (prefix: string) => `${prefix}••••••••`;
