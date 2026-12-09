/** Helpers for the Phase 2 demo data files (deterministic, no shared random sequence). */

/** Stable 0..1 value for a string (FNV-1a). */
export function hash01(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

export function addDays(date: string, n: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** ISO (UTC) for a business date and an IST hour/minute. */
export function istIso(date: string, hh: number, mm: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCMinutes(hh * 60 + mm - 330);
  return d.toISOString();
}

/** ISO timestamp shifted by n minutes. */
export const plusMinutes = (iso: string, n: number) => new Date(Date.parse(iso) + n * 60000).toISOString();

/** Haversine distance in metres. */
export function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Point `meters` away from `p` in direction `angle` (radians). */
export function offsetPoint(p: { lat: number; lng: number }, meters: number, angle: number) {
  const dLat = (meters * Math.cos(angle)) / 111000;
  const dLng = (meters * Math.sin(angle)) / (111000 * Math.cos((p.lat * Math.PI) / 180));
  return { lat: +(p.lat + dLat).toFixed(6), lng: +(p.lng + dLng).toFixed(6) };
}
