/**
 * Demo alerts (BRD Phase 2, ALT-01..03), tied to the users, sites and devices in mock-data.
 * Own file and own hash so the existing demo data does not change (see mock-overtime.ts).
 */
import { devices, siteById, TODAY, users } from "./mock-data";
import { addDays, hash01, istIso, offsetPoint as offset, plusMinutes } from "./mock-utils";
import type { Alert, AlertSeverity, AlertStatus, AlertType, LatLng } from "./types";

/** Default severity per alert type. */
export const ALERT_SEVERITY: Record<AlertType, AlertSeverity> = {
  MOCK_LOCATION_ATTEMPT: "HIGH",
  DEVICE_COMPROMISED: "HIGH",
  REPEATED_BLOCKS: "HIGH",
  LEFT_SITE: "MEDIUM",
  LOCATION_OFF_DURING_SHIFT: "MEDIUM",
  NEW_DEVICE: "LOW",
};

const TYPE_CYCLE: AlertType[] = [
  "LEFT_SITE",
  "LOCATION_OFF_DURING_SHIFT",
  "MOCK_LOCATION_ATTEMPT",
  "LEFT_SITE",
  "NEW_DEVICE",
  "REPEATED_BLOCKS",
  "LEFT_SITE",
  "DEVICE_COMPROMISED",
  "LOCATION_OFF_DURING_SHIFT",
];

const ACK_REMARKS: Record<AlertType, string> = {
  MOCK_LOCATION_ATTEMPT: "Called the employee, asked to uninstall the GPS app",
  DEVICE_COMPROMISED: "IT informed, checking the phone",
  REPEATED_BLOCKS: "Spoke to employee, GPS was weak inside the building",
  LEFT_SITE: "Supervisor confirmed a supplier visit",
  LOCATION_OFF_DURING_SHIFT: "Reminded employee to keep location on",
  NEW_DEVICE: "Waiting for the old phone to be returned",
};
const CLOSE_REMARKS: Record<AlertType, string> = {
  MOCK_LOCATION_ATTEMPT: "Warning issued, app removed",
  DEVICE_COMPROMISED: "Phone reset, device re-approved",
  REPEATED_BLOCKS: "Resolved, punches accepted after moving outdoors",
  LEFT_SITE: "Approved site visit",
  LOCATION_OFF_DURING_SHIFT: "Battery saver turned location off, resolved",
  NEW_DEVICE: "New device approved, old one revoked",
};

function buildAlerts(): Alert[] {
  const tracked = users.filter((u) => u.isAttendanceTracked && u.status === "ACTIVE");
  const list: Alert[] = [];
  for (let i = 0; i < 46; i++) {
    const id = `al${i + 1}`;
    const r = hash01(id);
    const r2 = hash01(`${id}-b`);
    const type = TYPE_CYCLE[i % TYPE_CYCLE.length];
    const user = tracked[(i * 7 + 3) % tracked.length];
    const site = siteById(user.primarySiteId)!;
    const back = Math.floor(i / 6);
    const date = addDays(TODAY, -back);
    const createdAt = istIso(date, 9 + Math.floor(r * 9), Math.floor(r2 * 60));
    const device = devices.find((d) => d.userId === user.id && d.status === "APPROVED") ?? devices.find((d) => d.userId === user.id);
    const angle = r2 * Math.PI * 2;

    let message = "";
    let location: LatLng | null = null;
    let data: Record<string, unknown> = {};
    switch (type) {
      case "LEFT_SITE": {
        const dist = 200 + Math.floor(r * 1300);
        const mins = 11 + Math.floor(r2 * 35);
        location = offset(site.center, dist, angle);
        message = `Outside ${site.name} for ${mins} min (${dist} m away)`;
        data = { site_id: site.id, distance_m: dist, outside_minutes: mins, ping_count: Math.ceil(mins / 15) + 1, lat: location.lat, lng: location.lng, accuracy_m: 8 + Math.floor(r2 * 20) };
        break;
      }
      case "LOCATION_OFF_DURING_SHIFT": {
        const mins = 6 + Math.floor(r * 40);
        message = `Location turned off during shift for ${mins} min`;
        data = { site_id: site.id, off_minutes: mins, battery_pct: 8 + Math.floor(r2 * 60), last_known: { lat: site.center.lat, lng: site.center.lng } };
        location = null;
        break;
      }
      case "MOCK_LOCATION_ATTEMPT": {
        const dist = 3000 + Math.floor(r * 9000);
        location = offset(site.center, dist, angle);
        message = `Fake GPS detected at ${r < 0.5 ? "check-in" : "check-out"} (${(dist / 1000).toFixed(1)} km from ${site.name})`;
        data = { attempt_type: r < 0.5 ? "CHECK_IN" : "CHECK_OUT", provider: "gps (mock)", blocked_attempt_id: `ba-${i}`, lat: location.lat, lng: location.lng, accuracy_m: 3 };
        break;
      }
      case "NEW_DEVICE": {
        const model = ["Samsung Galaxy S23", "iPhone 15", "Redmi 13C", "Vivo T3"][i % 4];
        message = `New device registered: ${model}, waiting for approval`;
        data = { device_model: model, platform: model.startsWith("iPhone") ? "IOS" : "ANDROID", previous_device: device?.model ?? null };
        break;
      }
      case "REPEATED_BLOCKS": {
        const dist = 150 + Math.floor(r * 700);
        location = offset(site.center, dist, angle);
        const count = 5 + Math.floor(r2 * 4);
        message = `${count} blocked attempts in 1 hour (outside geofence)`;
        data = { block_count: count, window_min: 60, reason: "OUTSIDE_GEOFENCE", nearest_site_id: site.id, distance_m: dist, lat: location.lat, lng: location.lng };
        break;
      }
      case "DEVICE_COMPROMISED": {
        location = offset(site.center, 10 + Math.floor(r * 40), angle);
        message = `Rooted device used for check-in (${device?.model ?? "unknown model"})`;
        data = { device_id: device?.id ?? null, device_model: device?.model ?? null, is_rooted: true, is_emulator: false, lat: location.lat, lng: location.lng };
        break;
      }
    }

    let status: AlertStatus;
    if (back === 0) status = r < 0.75 ? "OPEN" : "ACKNOWLEDGED";
    else if (back <= 2) status = r < 0.3 ? "OPEN" : r < 0.6 ? "ACKNOWLEDGED" : "CLOSED";
    else status = r < 0.1 ? "ACKNOWLEDGED" : "CLOSED";

    const handler = user.managerId ?? "u2";
    const acknowledged = status !== "OPEN";
    const closed = status === "CLOSED";
    const ackAt = plusMinutes(createdAt, 10 + Math.floor(r2 * 50));
    list.push({
      id,
      type,
      severity: ALERT_SEVERITY[type],
      userId: user.id,
      siteId: site.id,
      message,
      data,
      location,
      status,
      createdAt,
      acknowledgedBy: acknowledged ? handler : null,
      acknowledgedAt: acknowledged ? ackAt : null,
      remark: acknowledged ? ACK_REMARKS[type] : null,
      closedBy: closed ? "u2" : null,
      closedAt: closed ? plusMinutes(ackAt, 60 + Math.floor(r * 180)) : null,
      closeRemark: closed ? CLOSE_REMARKS[type] : null,
    });
  }
  return list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export const initialAlerts: Alert[] = buildAlerts();
