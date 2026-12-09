/** Geofence maths for display only: the server decides with PostGIS (SITE-07). */

export interface Pt {
  lat: number;
  lng: number;
}

/** Haversine distance in metres. */
export function distanceM(a: Pt, b: Pt) {
  const R = 6371000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Ray-casting point-in-polygon. */
export function insidePolygon(p: Pt, poly: Pt[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].lng, yi = poly[i].lat, xj = poly[j].lng, yj = poly[j].lat;
    if (yi > p.lat !== yj > p.lat && p.lng < ((xj - xi) * (p.lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Shortest distance in metres from p to the polygon's outline (local flat projection). */
export function distanceToPolygonM(p: Pt, poly: Pt[]) {
  const mPerLat = 111_320;
  const mPerLng = 111_320 * Math.cos((p.lat * Math.PI) / 180);
  const xy = (q: Pt) => ({ x: (q.lng - p.lng) * mPerLng, y: (q.lat - p.lat) * mPerLat });
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = xy(poly[i]);
    const b = xy(poly[(i + 1) % poly.length]);
    const dx = b.x - a.x, dy = b.y - a.y;
    const len2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, -(a.x * dx + a.y * dy) / len2));
    best = Math.min(best, Math.hypot(a.x + t * dx, a.y + t * dy));
  }
  return best;
}

export interface FenceLike {
  id: string;
  name: string;
  geofence_type: "CIRCLE" | "POLYGON";
  center: Pt;
  radius_m: number | null;
  polygon: Pt[] | null;
}

/** Distance outside a fence in metres (0 when inside). */
export function outsideByM(p: Pt, f: FenceLike) {
  if (f.geofence_type === "POLYGON" && f.polygon?.length) {
    return insidePolygon(p, f.polygon) ? 0 : distanceToPolygonM(p, f.polygon);
  }
  return Math.max(0, distanceM(p, f.center) - (f.radius_m ?? 0));
}

/** The fence the point is inside, or the nearest one with its distance. */
export function nearestFence<T extends FenceLike>(p: Pt, fences: T[]) {
  let best: { fence: T; outsideM: number; centreM: number } | null = null;
  for (const f of fences) {
    const outsideM = outsideByM(p, f);
    if (!best || outsideM < best.outsideM) best = { fence: f, outsideM, centreM: distanceM(p, f.center) };
  }
  return best;
}
