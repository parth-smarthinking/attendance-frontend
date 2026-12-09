"use client";

import { useEffect, useState } from "react";

import type { MeSiteGeofence } from "@/lib/api";
import { nearestFence } from "@/lib/geo";

export interface Fix {
  lat: number;
  lng: number;
  accuracy: number;
  altitude: number | null;
  /** fix time, ms since epoch */
  timestamp: number;
}

export type LocationState =
  | { kind: "checking" }
  | { kind: "unsupported" }
  | { kind: "denied" }
  | { kind: "off"; message: string }
  | { kind: "fix"; fix: Fix };

export type PermissionStateX = "granted" | "prompt" | "denied" | "unknown";

/** Browser geolocation permission (LOC-03). */
export async function queryPermission(): Promise<PermissionStateX> {
  if (!("geolocation" in navigator)) return "denied";
  try {
    const st = await navigator.permissions.query({ name: "geolocation" });
    return st.state;
  } catch {
    return "unknown";
  }
}

function fromError(err: GeolocationPositionError): LocationState {
  if (err.code === err.PERMISSION_DENIED) return { kind: "denied" };
  if (err.code === err.TIMEOUT) return { kind: "off", message: "Couldn't get a GPS fix. Move to an open area and try again." };
  return { kind: "off", message: "Location is turned off on this phone." };
}

/** Live position for the Home banner (LOC-10). Display only; the server re-checks every punch. */
export function useLiveLocation(sites: MeSiteGeofence[] | undefined, retryKey = 0): LocationState {
  const sitesKey = sites?.map((s) => s.id).join(",") ?? "";
  const key = `${sitesKey}|${retryKey}`;
  const [state, setState] = useState<{ key: string; value: LocationState } | null>(null);
  const supported = typeof navigator !== "undefined" && "geolocation" in navigator;

  useEffect(() => {
    if (!sites) return;
    const set = (value: LocationState) => setState({ key, value });
    if (!supported) return;
    const id = navigator.geolocation.watchPosition(
      (p) =>
        set({
          kind: "fix",
          fix: { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy, altitude: p.coords.altitude, timestamp: p.timestamp },
        }),
      (err) => set(fromError(err)),
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, supported]);

  if (!supported) return { kind: "unsupported" };
  return state && state.key === key ? state.value : { kind: "checking" };
}

/** LOC-04: a fresh high-accuracy fix at punch time (never a cached one older than 10 s). */
export function getFreshFix(): Promise<Fix> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject({ kind: "unsupported" } satisfies LocationState);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy, altitude: p.coords.altitude, timestamp: p.timestamp }),
      (err) => reject(fromError(err)),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20_000 },
    );
  });
}

/** Ask the browser for permission by requesting one position. */
export function requestPermission(): Promise<PermissionStateX> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve("denied");
    navigator.geolocation.getCurrentPosition(
      () => resolve("granted"),
      (err) => resolve(err.code === err.PERMISSION_DENIED ? "denied" : "granted"),
      { enableHighAccuracy: true, timeout: 20_000 },
    );
  });
}

export type Presence =
  | { kind: "inside"; siteName: string; accuracy: number }
  | { kind: "outside"; siteName: string; distanceM: number; accuracy: number }
  | { kind: "weak"; accuracy: number; limit: number };

/** What the banner says for a fix: weak signal, outside (distance), or inside a site. */
export function presenceOf(fix: Fix, sites: MeSiteGeofence[], defaultLimit: number): Presence | null {
  const near = nearestFence(fix, sites);
  if (!near) return null;
  const limit = near.fence.max_accuracy_m ?? defaultLimit;
  if (fix.accuracy > limit) return { kind: "weak", accuracy: fix.accuracy, limit };
  if (near.outsideM > 0) return { kind: "outside", siteName: near.fence.name, distanceM: Math.round(near.outsideM), accuracy: fix.accuracy };
  return { kind: "inside", siteName: near.fence.name, accuracy: fix.accuracy };
}
