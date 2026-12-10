"use client";

import { useSyncExternalStore } from "react";

/**
 * Keeps the Alerts page and the top-bar bell in sync. Both load from GET /alerts and include
 * this version in their load keys; after acknowledging or closing, call notifyAlertsChanged()
 * so both reload.
 */
let version = 0;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAlertsVersion() {
  return useSyncExternalStore(subscribe, () => version, () => 0);
}

export function notifyAlertsChanged() {
  version += 1;
  listeners.forEach((l) => l());
}
