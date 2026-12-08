import type { LatLng, Site } from "@/lib/types";

/** Pin colours for the site list (Cobalt & Porcelain tokens only). Inactive sites are always grey. */
const PIN_COLORS = ["#2864c5", "#16a477", "#173b75", "#e9a23b", "#7c5cd6", "#d94b55"];

export function sitePinColor(site: Site, index: number) {
  return site.status === "INACTIVE" ? "#8a94a6" : PIN_COLORS[index % PIN_COLORS.length];
}

export function fmtTimeWindow(from: string | null, to: string | null) {
  return from && to ? `${from} – ${to}` : "Any time";
}

/** Average of the polygon points (good enough to place the centre marker). */
export function centroid(points: LatLng[]): LatLng {
  const n = points.length || 1;
  return {
    lat: points.reduce((a, p) => a + p.lat, 0) / n,
    lng: points.reduce((a, p) => a + p.lng, 0) / n,
  };
}

/** Approximate distance (m) from a point to the polygon boundary (equirectangular projection). */
export function distanceToPolygonEdgeM(p: LatLng, poly: LatLng[]) {
  const k = 111320;
  const cos = Math.cos((p.lat * Math.PI) / 180);
  const toXY = (q: LatLng) => ({ x: (q.lng - p.lng) * k * cos, y: (q.lat - p.lat) * k });
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = toXY(poly[i]);
    const b = toXY(poly[(i + 1) % poly.length]);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, -(a.x * dx + a.y * dy) / len2));
    const cx = a.x + t * dx;
    const cy = a.y + t * dy;
    best = Math.min(best, Math.hypot(cx, cy));
  }
  return best;
}
