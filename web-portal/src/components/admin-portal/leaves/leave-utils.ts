import type { HalfDaySession } from "@/lib/types";

/** 1 → "1 day", 2.5 → "2.5 days", 0.5 → "0.5 day", 0 → "0 days". */
export const fmtDays = (n: number) => `${n} ${n > 1 || n === 0 ? "days" : "day"}`;

export const fmtHalfDay = (h: HalfDaySession | null) => (h === "FIRST_HALF" ? "First half" : h === "SECOND_HALF" ? "Second half" : "–");

/** Leave day counts: 3 → "3", 2.5 → "2.5", 13.75 → "13.75". */
export const fmtLeaveNum = (n: number) => String(Number(n.toFixed(2)));

/** Adjustments: +2, −1.5, 0. */
export const fmtSigned = (n: number) => (n > 0 ? `+${fmtLeaveNum(n)}` : n < 0 ? `−${fmtLeaveNum(-n)}` : "0");

/**
 * Plain-language names for the balance ledger, used on every leave balance view.
 * `term` is the payroll / API name (Opening, Credited…), kept in tooltips and the CSV export.
 */
export const LEDGER = {
  opening: { label: "From last year", term: "Opening", help: "Unused days carried forward from last year." },
  credited: { label: "Added this year", term: "Credited", help: "Days given so far this year: 1.25 every month, 15 by December." },
  used: { label: "Taken", term: "Used", help: "Approved leave the employee has already taken this year." },
  adjusted: { label: "Changed by HR", term: "Adjusted", help: "Days HR gave or took away by hand (the Change balance button)." },
  balance: { label: "Days left", term: "Balance", help: "Days the employee can still take." },
} as const;

export type LedgerKey = keyof typeof LEDGER;
export const LEDGER_KEYS: LedgerKey[] = ["opening", "credited", "used", "adjusted", "balance"];

type Ledger = { opening: number; credited: number; adjusted: number; balance: number };

/** All days the employee got this year (before leave taken). */
export const totalGiven = (b: Ledger) => b.opening + b.credited + b.adjusted;

/** Running low: 1 day or less left. */
export const LOW_BALANCE = 1;
export const isLowBalance = (b: Ledger) => b.balance <= LOW_BALANCE;

/** Leave type attachment rule, in words. */
export const ATTACHMENT_RULE_LABEL = {
  NONE: "Not needed",
  OPTIONAL: "Optional",
  REQUIRED_ABOVE_DAYS: "Required above some days",
  ALWAYS: "Always required",
} as const;

export const fmtAttachmentRule = (rule: keyof typeof ATTACHMENT_RULE_LABEL, afterDays: number | null) =>
  rule === "REQUIRED_ABOVE_DAYS" ? `Required above ${fmtDays(afterDays ?? 0)}` : ATTACHMENT_RULE_LABEL[rule];
