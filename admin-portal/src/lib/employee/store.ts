"use client";

import { useSyncExternalStore } from "react";

import type { DeviceStatus, Role } from "@/lib/types";

/**
 * Tiny localStorage-backed stores for the employee pages. The server render always sees the
 * initial value, so pages must wait for useHydrated() before trusting what they read.
 */
function createStore<T>(key: string, initial: T) {
  const listeners = new Set<() => void>();
  let cache: { raw: string | null; value: T } | null = null;

  function read(): T {
    const raw = localStorage.getItem(key);
    if (cache && cache.raw === raw) return cache.value;
    let value = initial;
    try {
      if (raw) value = { ...initial, ...JSON.parse(raw) };
    } catch {
      /* corrupt entry: fall back to initial */
    }
    cache = { raw, value };
    return value;
  }

  function set(next: T | ((prev: T) => T)) {
    const value = typeof next === "function" ? (next as (p: T) => T)(read()) : next;
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
    listeners.forEach((l) => l());
  }

  function subscribe(l: () => void) {
    listeners.add(l);
    const onStorage = (e: StorageEvent) => e.key === key && l();
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(l);
      window.removeEventListener("storage", onStorage);
    };
  }

  return {
    get: read,
    set,
    use: () => useSyncExternalStore(subscribe, read, () => initial),
  };
}

const noop = () => () => {};
/** False during the server render and the hydration pass, true afterwards. */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}

/* ---------- signed-in employee ---------- */

export interface EmployeeSession {
  userId: string;
  fullName: string;
  employeeCode: string;
  role: Role;
  phone: string;
  accessToken: string;
  refreshToken: string;
  deviceStatus: DeviceStatus;
  /** Show the location explainer (M5) once after first login. */
  locationIntroSeen: boolean;
}

export const sessionStore = createStore<EmployeeSession | null>("wt.employee.session", null);

/* ---------- browser device ID (web stand-in for DEV-02) ---------- */

export function getDeviceUid() {
  const key = "wt.device_uid";
  let uid = localStorage.getItem(key);
  if (!uid) {
    uid = `web-${crypto.randomUUID()}`;
    localStorage.setItem(key, uid);
  }
  return uid;
}

/** Short browser + OS label for the device record, e.g. "Chrome on Android". */
export function describeBrowser() {
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac OS X/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : "Linux";
  return { browser, os, label: `${browser} on ${os}` };
}

/* ---------- demo controls (mock API only) ---------- */

/** Mock mode until the backend exists. Set NEXT_PUBLIC_USE_MOCK_API=false to call the real API. */
export const DEMO_MODE = process.env.NEXT_PUBLIC_USE_MOCK_API !== "false";

export type LocationScenario = "inside" | "outside" | "low-accuracy" | "off" | "denied" | "real";

export interface DemoSettings {
  location: LocationScenario;
  device: DeviceStatus;
  enforceShiftWindow: boolean;
}

export const demoStore = createStore<DemoSettings>("wt.employee.demo", {
  location: "inside",
  device: "APPROVED",
  enforceShiftWindow: false,
});

/* ---------- clock (Asia/Kolkata business timezone) ---------- */

const ymdFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" });
const hmFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** Today's business date, YYYY-MM-DD. */
export const todayIst = (d = new Date()) => ymdFmt.format(d);
/** Minutes since midnight in IST. */
export function minutesIst(d = new Date()) {
  const [h, m] = hmFmt.format(d).split(":").map(Number);
  return h * 60 + m;
}
export const hmToMin = (hm: string) => {
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + m;
};
export const minToHm = (min: number) => {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
/** "09:30" → "9:30 AM" */
export function fmtHm(hm: string) {
  const [h, m] = hm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** Bumped by the demo panel so open pages refetch from the mock API. */
export const refreshStore = createStore<{ n: number }>("wt.employee.refresh", { n: 0 });
export const bumpRefresh = () => refreshStore.set((s) => ({ n: (s?.n ?? 0) + 1 }));
