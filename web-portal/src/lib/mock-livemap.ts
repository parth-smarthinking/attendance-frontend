/**
 * Demo live-map positions (BRD Phase 2, MAP-01 / PING-01) for users checked in today.
 * Own file and own hash so the existing demo data does not change (see mock-overtime.ts).
 */
import { attendanceDays, siteById, TODAY } from "./mock-data";
import { distanceMeters, hash01, offsetPoint, plusMinutes } from "./mock-utils";
import type { LivePosition, Site } from "./types";

/** Demo "now": 13:30 IST on the demo day. Last seen and staleness are measured from it. */
export const LIVE_NOW = `${TODAY}T08:00:00Z`;

/** BRD 9.4 live map: a position older than this is stale (red pin). */
export const STALE_AFTER_MIN = 30;

export const minutesSince = (iso: string) => Math.max(0, Math.round((Date.parse(LIVE_NOW) - Date.parse(iso)) / 60000));
export const isStale = (p: LivePosition) => minutesSince(p.lastSeenAt) > STALE_AFTER_MIN;

/** Rough fence size in metres, used only to place demo points inside or outside it. */
const fenceRadius = (s: Site) => s.radiusM ?? 150;

function buildLivePositions(): LivePosition[] {
  const list: LivePosition[] = [];
  const now = Date.parse(LIVE_NOW);
  for (const day of attendanceDays) {
    if (day.date !== TODAY || !day.checkInAt || day.checkOutAt) continue;
    if (Date.parse(day.checkInAt) > now) continue; // evening / night shifts that have not started yet
    const site = siteById(day.checkInSiteId);
    if (!site) continue;

    const r = hash01(`${day.userId}-live`);
    const r2 = hash01(`${day.userId}-live-b`);
    const outside = r < 0.12 || (r >= 0.24 && r < 0.28);
    const stale = r >= 0.12 && r < 0.28;
    const angle = r2 * Math.PI * 2;

    const position = outside
      ? offsetPoint(site.center, fenceRadius(site) + 150 + Math.floor(r2 * 800), angle)
      : offsetPoint(site.center, Math.floor(r2 * fenceRadius(site) * 0.55), angle);

    const minutesAgo = stale ? 35 + Math.floor(r2 * 105) : 1 + Math.floor(r2 * 13);
    let lastSeenAt = plusMinutes(LIVE_NOW, -minutesAgo);
    let source: LivePosition["source"] = "PING";
    if (lastSeenAt < day.checkInAt) {
      lastSeenAt = day.checkInAt;
      source = "PUNCH";
    }

    list.push({
      userId: day.userId,
      attendanceDayId: day.id,
      status: day.status,
      siteId: site.id,
      insideSiteId: outside ? null : site.id,
      distanceM: Math.round(distanceMeters(position, site.center)),
      position,
      accuracyM: 5 + Math.floor(r * 30),
      lastSeenAt,
      batteryPct: stale ? 4 + Math.floor(r2 * 20) : 18 + Math.floor(hash01(`${day.userId}-bat`) * 80),
      locationEnabled: !(stale && r2 < 0.5),
      source,
    });
  }
  return list;
}

export const livePositions: LivePosition[] = buildLivePositions();
