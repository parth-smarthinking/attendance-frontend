"use client";

import { useSyncExternalStore } from "react";

import { initialAlerts } from "./mock-alerts";
import type { Alert } from "./types";

/**
 * Tiny in-memory alerts store so the Alerts page and the top-bar bell stay in sync
 * (acknowledging on the page updates the bell count). Replace with GET /alerts and the
 * Socket.IO `alert.created` event (BRD 9.3) once the backend exists.
 */
let state: Alert[] = initialAlerts;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAlerts() {
  return useSyncExternalStore(subscribe, () => state, () => initialAlerts);
}

export function updateAlerts(fn: (list: Alert[]) => Alert[]) {
  state = fn(state);
  listeners.forEach((l) => l());
}
