import * as Crypto from 'expo-crypto';
import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { batteryPct } from '@/lib/device/battery';
import { checkIntegrity, isDevSimulator } from '@/lib/device/integrity';
import type { LatLng, PunchFix, SiteGeofence, Today } from '@/types/api';

/** What the location banner on Home shows (LOC-02 / LOC-10). */
export type Presence =
  | { kind: 'checking' }
  | { kind: 'denied'; approximate?: boolean }
  | { kind: 'off' }
  | { kind: 'mocked' }
  | { kind: 'weak'; accuracy: number; limit: number }
  | { kind: 'outside'; site: string; distance: number; accuracy: number }
  | { kind: 'inside'; site: string; siteId: string; accuracy: number; travel?: boolean }
  | { kind: 'no-site' };

const R = 6_371_000;
const rad = (d: number) => (d * Math.PI) / 180;

/** Great-circle distance in metres. */
export function haversine(a: LatLng, b: LatLng) {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Local flat projection around `o`, in metres. Fine at site scale. */
function project(p: LatLng, o: LatLng) {
  return { x: rad(p.lng - o.lng) * R * Math.cos(rad(o.lat)), y: rad(p.lat - o.lat) * R };
}

function insidePolygon(p: LatLng, poly: LatLng[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.lat > p.lat !== b.lat > p.lat && p.lng < ((b.lng - a.lng) * (p.lat - a.lat)) / (b.lat - a.lat) + a.lng) inside = !inside;
  }
  return inside;
}

function distanceToEdges(p: LatLng, poly: LatLng[]) {
  let best = Infinity;
  const pts = poly.map((q) => project(q, p));
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, -(a.x * dx + a.y * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(a.x + t * dx, a.y + t * dy));
  }
  return best;
}

/** Metres outside the site fence; 0 when inside. */
export function distanceOutside(p: LatLng, site: SiteGeofence) {
  if (site.geofence_type === 'POLYGON' && site.polygon?.length) return insidePolygon(p, site.polygon) ? 0 : distanceToEdges(p, site.polygon);
  return Math.max(0, haversine(p, site.center) - (site.radius_m ?? 0));
}

export function evaluate(loc: Location.LocationObject, today: Today): Presence {
  if (loc.mocked && !isDevSimulator) return { kind: 'mocked' };
  // On an approved trip the trip's places count too.
  const trip = new Set((today.travel?.places ?? []).map((s) => s.id));
  const places = [...today.sites, ...(today.travel?.places ?? []).filter((t) => !today.sites.some((s) => s.id === t.id))];
  if (!places.length) return { kind: 'no-site' };
  const p = { lat: loc.coords.latitude, lng: loc.coords.longitude };
  const accuracy = Math.round(loc.coords.accuracy ?? 9999);
  const ranked = places.map((s) => ({ s, d: distanceOutside(p, s) })).sort((a, b) => a.d - b.d);
  const near = ranked[0];
  const limit = near.s.max_accuracy_m ?? today.limits.max_accuracy_m;
  if (accuracy > limit) return { kind: 'weak', accuracy, limit };
  if (near.d > 0) return { kind: 'outside', site: near.s.name, distance: Math.round(near.d), accuracy };
  return { kind: 'inside', site: near.s.name, siteId: near.s.id, accuracy, travel: trip.has(near.s.id) };
}

/** Watches GPS while the screen is open and the app is in front. `retry` re-checks permission and services. */
export function usePresence(today: Today | undefined) {
  const [presence, setPresence] = useState<Presence>({ kind: 'checking' });
  const [run, setRun] = useState(0);
  const todayRef = useRef(today);
  useEffect(() => {
    todayRef.current = today;
  }, [today]);
  const last = useRef<Location.LocationObject | null>(null);
  // The Android "turn on location" dialog is shown on open and on Retry only,
  // never on the app-resume re-check (the dialog itself pauses the app).
  const mayPrompt = useRef(true);

  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;

    async function start() {
      const perm = await Location.getForegroundPermissionsAsync();
      if (cancelled) return;
      if (perm.status !== 'granted') return setPresence({ kind: 'denied' });
      // Android "Approximate" grants give a fix that can be km off: geofencing needs "Precise".
      if (perm.android?.accuracy === 'coarse') return setPresence({ kind: 'denied', approximate: true });
      const prompt = mayPrompt.current;
      mayPrompt.current = false;
      if (!(await Location.hasServicesEnabledAsync())) {
        if (!(prompt && (await askToEnable()))) return !cancelled && setPresence({ kind: 'off' });
      }
      if (cancelled) return;
      const onFix = (loc: Location.LocationObject) => {
        last.current = loc;
        if (todayRef.current) setPresence(evaluate(loc, todayRef.current));
      };
      const watch = (accuracy: Location.Accuracy) =>
        Location.watchPositionAsync({ accuracy, timeInterval: 5_000, distanceInterval: 3, mayShowUserSettingsDialog: prompt }, onFix);
      try {
        sub = await watch(Location.Accuracy.High);
      } catch {
        // Some Android phones reject high accuracy when "Google Location Accuracy" is off.
        sub = await watch(Location.Accuracy.Balanced);
      }
      if (cancelled) sub.remove();
    }

    start().catch(async () => {
      if (cancelled) return;
      const on = await Location.hasServicesEnabledAsync().catch(() => false);
      if (!cancelled) setPresence(on ? { kind: 'weak', accuracy: 9999, limit: todayRef.current?.limits.max_accuracy_m ?? 50 } : { kind: 'off' });
    });
    // Coming back to the app (for example from Settings) re-checks everything.
    const appState = AppState.addEventListener('change', (s) => s === 'active' && setRun((n) => n + 1));
    return () => {
      cancelled = true;
      sub?.remove();
      appState.remove();
    };
  }, [run]);

  // Location turned back on (or allowed) without leaving the app, e.g. from quick settings: start watching again.
  const blocked = presence.kind === 'off' || presence.kind === 'denied';
  useEffect(() => {
    if (!blocked) return;
    const tick = setInterval(async () => {
      const perm = await Location.getForegroundPermissionsAsync().catch(() => null);
      const ok = perm?.status === 'granted' && perm.android?.accuracy !== 'coarse' && (await Location.hasServicesEnabledAsync().catch(() => false));
      if (ok) setRun((n) => n + 1);
    }, 3_000);
    return () => clearInterval(tick);
  }, [blocked]);

  // Sites arrive after the first fix: evaluate the fix we already have.
  useEffect(() => {
    if (today && last.current) setPresence(evaluate(last.current, today));
  }, [today]);

  const retry = useCallback(() => {
    mayPrompt.current = true;
    setPresence({ kind: 'checking' });
    setRun((n) => n + 1);
  }, []);
  return { presence, retry };
}

/** Android: shows the system "turn on location" dialog. True when the user turned it on. */
async function askToEnable() {
  if (Platform.OS !== 'android') return false;
  try {
    await Location.enableNetworkProviderAsync();
    return await Location.hasServicesEnabledAsync();
  } catch {
    return false;
  }
}

/** A fresh, high-accuracy fix for a punch. The server refuses fixes older than 30 s (STALE_LOCATION). */
export async function getPunchFix(): Promise<PunchFix> {
  const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest }).catch(() =>
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
  );
  const { isRooted } = checkIntegrity();
  return {
    idempotency_key: Crypto.randomUUID(),
    latitude: loc.coords.latitude,
    longitude: loc.coords.longitude,
    accuracy_m: Math.round((loc.coords.accuracy ?? 9999) * 100) / 100,
    altitude_m: loc.coords.altitude ?? undefined,
    location_time: new Date(loc.timestamp).toISOString(),
    device_time: new Date().toISOString(),
    is_mocked: isDevSimulator ? false : !!loc.mocked,
    is_rooted: isRooted,
    battery_pct: await batteryPct(),
  };
}
