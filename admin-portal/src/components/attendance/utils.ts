/** Small date / CSV helpers shared by the attendance, punches and blocked-attempt pages. */

const IST_OFFSET_MIN = 330;

/** Business date (YYYY-MM-DD, Asia/Kolkata) of an ISO timestamp. Deterministic, safe during render. */
export function istDate(iso: string) {
  return new Date(Date.parse(iso) + IST_OFFSET_MIN * 60000).toISOString().slice(0, 10);
}

/** Minutes since local (IST) midnight for an ISO timestamp. */
export function istMinutes(iso: string) {
  const d = new Date(Date.parse(iso) + IST_OFFSET_MIN * 60000);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

/** "HH:mm" (IST) for an <input type="time">. */
export function istHHmm(iso: string | null) {
  if (!iso) return "";
  const m = istMinutes(iso);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** ISO (UTC) from a business date and an IST "HH:mm". */
export function isoFromIst(date: string, hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCMinutes(h * 60 + m - IST_OFFSET_MIN);
  return d.toISOString();
}

export function addDays(date: string, n: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const inRange = (ymd: string, from: string, to: string) => (!from || ymd >= from) && (!to || ymd <= to);

export type SortDir = "asc" | "desc";

export function compare(a: string | number | null | undefined, b: string | number | null | undefined) {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Build a CSV and trigger a download. Call only from event handlers. */
export function downloadCsv(filename: string, header: string[], rows: (string | number | null | undefined)[][]) {
  const esc = (v: string | number | null | undefined) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [header, ...rows].map((r) => r.map(esc).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const osmUrl = (lat: number, lng: number) =>
  `https://www.openstreetmap.org/?mlat=${lat.toFixed(6)}&mlon=${lng.toFixed(6)}#map=18/${lat.toFixed(6)}/${lng.toFixed(6)}`;
