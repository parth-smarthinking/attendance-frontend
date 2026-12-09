"use client";

import { useEffect } from "react";

import { createStore } from "@/lib/local-store";

import { ApiError, getToday, sendPings, type Ping } from "./api";
import { getFreshFix } from "./location";

/**
 * In-shift location pings (BRD PING-01..03, POST /me/pings) while the employee is checked in.
 *
 * A browser can only read location while the portal is open, so pings are sent from any open
 * /me page: one right after check-in, then every `ping_interval_min` (Settings, 15 by default).
 * Pings that fail to send (offline) are kept and sent with the next one. The backend ignores
 * pings outside the open attendance session and raises the "outside site" alert itself.
 */

const DEFAULT_INTERVAL_MIN = 15;
/** How often the timer wakes up to see if a ping is due. */
const TICK_MS = 60_000;
/** The backend takes at most 50 pings per call. */
const MAX_QUEUE = 50;

interface PingState {
  /** When the next ping is due (ms since epoch); 0 = as soon as possible. */
  nextAt: number;
  intervalMin: number;
  /** Pings that could not be sent yet. */
  queue: Ping[];
}

const pingStore = createStore<PingState>("wt.employee.pings", { nextAt: 0, intervalMin: DEFAULT_INTERVAL_MIN, queue: [] });

/** Ask for a ping on the next tick, e.g. right after a check-in. */
export function pingSoon() {
  pingStore.set((s) => ({ ...(s ?? { intervalMin: DEFAULT_INTERVAL_MIN, queue: [] }), nextAt: 0 }));
}

async function battery(): Promise<number | undefined> {
  try {
    const nav = navigator as Navigator & { getBattery?: () => Promise<{ level: number }> };
    const b = await nav.getBattery?.();
    return b ? Math.round(b.level * 100) : undefined;
  } catch {
    return undefined;
  }
}

async function capture(): Promise<Ping> {
  const battery_pct = await battery();
  const base = { is_mocked: false, captured_at: new Date().toISOString(), ...(battery_pct != null ? { battery_pct } : {}) };
  try {
    const fix = await getFreshFix();
    return { ...base, location_enabled: true, lat: fix.lat, lng: fix.lng, accuracy_m: Math.round(fix.accuracy * 100) / 100 };
  } catch {
    // Location off or permission denied: still report it, the backend records the gap.
    return { ...base, location_enabled: false };
  }
}

let running = false;

/** One check: if a ping is due and the employee is checked in, capture and send it. */
async function tick() {
  const state = pingStore.get();
  if (running || Date.now() < state.nextAt) return;
  running = true;
  try {
    const today = await getToday();
    const intervalMin = today.limits.ping_interval_min ?? DEFAULT_INTERVAL_MIN;
    const next = Date.now() + intervalMin * 60_000;
    if (today.state !== "CHECKED_IN") {
      // Nothing to send; drop pings from a session that has ended.
      pingStore.set({ nextAt: next, intervalMin, queue: [] });
      return;
    }
    const queue = [...state.queue, await capture()].slice(-MAX_QUEUE);
    try {
      await sendPings(queue);
      pingStore.set({ nextAt: next, intervalMin, queue: [] });
    } catch (e) {
      // NOT_CHECKED_IN, DEVICE_NOT_APPROVED, validation: the pings will never be accepted.
      const keep = !(e instanceof ApiError) || e.status === 0 || e.status === 429 || e.status >= 500;
      pingStore.set({ nextAt: next, intervalMin, queue: keep ? queue : [] });
    }
  } catch {
    // /me/today failed (offline); try again on the next tick.
  } finally {
    running = false;
  }
}

/** Mount once on the employee pages: sends pings while the employee is checked in. */
export function usePings(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    void tick();
    const id = setInterval(() => void tick(), TICK_MS);
    const onVisible = () => document.visibilityState === "visible" && void tick();
    const onOnline = () => void tick();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    const unsub = pingStore.subscribe(() => pingStore.get().nextAt === 0 && void tick());
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
      unsub();
    };
  }, [enabled]);
}
