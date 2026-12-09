"use client";

import { useSyncExternalStore } from "react";

/** Business dates are in India time (backend setting `timezone`, default Asia/Kolkata). */
const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });

/** Today's business date, YYYY-MM-DD. */
export const todayIso = (d = new Date()) => ymd.format(d);

const noop = () => () => {};

/**
 * Today's date for rendering. "" during the server render and hydration (the clock isn't read
 * while prerendering), the real date right after.
 */
export function useToday(): string {
  return useSyncExternalStore(noop, todayIso, () => "");
}
