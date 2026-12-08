/** Pure calendar math on YYYY-MM-DD strings (no "now" — callers pass TODAY). */

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const ymd = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

export function parseYm(date: string) {
  return { year: Number(date.slice(0, 4)), month: Number(date.slice(5, 7)) - 1 };
}

export function addMonths(year: number, month: number, n: number) {
  const t = year * 12 + month + n;
  return { year: Math.floor(t / 12), month: ((t % 12) + 12) % 12 };
}

/** 6x7 grid of dates (Sunday first) covering the month, with leading/trailing days. */
export function monthGrid(year: number, month: number) {
  const firstDow = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const start = Date.UTC(year, month, 1 - firstDow);
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start + i * 86400000);
    return { date: d.toISOString().slice(0, 10), day: d.getUTCDate(), inMonth: d.getUTCMonth() === month };
  });
}
