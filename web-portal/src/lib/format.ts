/** Formatting helpers. Always render in Asia/Kolkata so server and client output match. */
const TZ = "Asia/Kolkata";

const timeFmt = new Intl.DateTimeFormat("en-IN", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: true });
const dateFmt = new Intl.DateTimeFormat("en-IN", { timeZone: TZ, day: "2-digit", month: "short", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("en-IN", { timeZone: TZ, day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: true });
const longDateFmt = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" });
const weekdayFmt = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", weekday: "short" });
const businessYmdFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });

/** Today's business date in IST, YYYY-MM-DD. */
export const businessToday = (d = new Date()) => businessYmdFmt.format(d);

export const fmtTime = (iso: string | null | undefined) => (iso ? timeFmt.format(new Date(iso)).toUpperCase() : "–");
export const fmtDateTime = (iso: string | null | undefined) => (iso ? dateTimeFmt.format(new Date(iso)) : "–");
/** For ISO timestamps. */
export const fmtDateOfIso = (iso: string | null | undefined) => (iso ? dateFmt.format(new Date(iso)) : "–");
/** For business dates (YYYY-MM-DD). */
export const fmtDate = (ymd: string | null | undefined) =>
  ymd ? new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", day: "2-digit", month: "short", year: "numeric" }).format(new Date(`${ymd}T00:00:00Z`)) : "–";
export const fmtLongDate = (ymd: string) => longDateFmt.format(new Date(`${ymd}T00:00:00Z`));
export const fmtWeekday = (ymd: string) => weekdayFmt.format(new Date(`${ymd}T00:00:00Z`));

export function fmtMinutes(min: number | null | undefined) {
  if (!min) return "–";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const fmtRole = (role: string) =>
  ({ SUPER_ADMIN: "Super Admin", ADMIN: "Admin", EMPLOYEE: "Employee" } as Record<string, string>)[role] ?? role;

export const humanize = (code: string) =>
  code.toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export const initials = (name: string) =>
  name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

export const fmtPlatform = (p: string) => ({ IOS: "iOS", ANDROID: "Android", WEB: "Web browser" })[p] ?? p;
