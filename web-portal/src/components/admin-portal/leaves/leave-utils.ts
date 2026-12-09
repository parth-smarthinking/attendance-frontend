import type { HalfDaySession } from "@/lib/types";

/** 1 → "1 day", 2.5 → "2.5 days", 0.5 → "0.5 day". */
export const fmtDays = (n: number) => `${n} ${n > 1 ? "days" : "day"}`;

export const fmtHalfDay = (h: HalfDaySession | null) => (h === "FIRST_HALF" ? "First half" : h === "SECOND_HALF" ? "Second half" : "–");
