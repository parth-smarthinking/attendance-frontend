import type { Shift } from "@/lib/types";

/** Block colours for the week grid (Cobalt & Porcelain tokens only). Inactive shifts are grey. */
const SHIFT_COLORS = ["#2864c5", "#16a477", "#e9a23b", "#173b75", "#7c5cd6", "#ea7a2e"];

export function shiftColor(shift: Shift, index: number) {
  return shift.isActive ? SHIFT_COLORS[index % SHIFT_COLORS.length] : "#8a94a6";
}

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** "09:30" -> "9:30 AM" */
export function fmtClock(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** Shift length in minutes, wrapping past midnight. */
export function shiftLengthMin(start: string, end: string) {
  const d = toMin(end) - toMin(start);
  return d <= 0 ? d + 1440 : d;
}

export const isNight = (start: string, end: string) => !!start && !!end && toMin(end) < toMin(start);
