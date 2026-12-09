"use client";

import { useSyncExternalStore } from "react";

/**
 * Tiny browser-storage stores. The server render always sees the initial value, so pages must
 * wait for useHydrated() before trusting what they read.
 *
 * `storage` picks where the value lives; it is read on every call, so a store can move between
 * localStorage ("remember me") and sessionStorage (this tab only).
 */
export function createStore<T>(key: string, initial: T, storage: () => Storage = () => localStorage) {
  const listeners = new Set<() => void>();
  let cache: { raw: string | null; value: T } | null = null;

  function read(): T {
    const raw = storage().getItem(key);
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
    if (value === null) storage().removeItem(key);
    else storage().setItem(key, JSON.stringify(value));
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
    subscribe,
    use: () => useSyncExternalStore(subscribe, read, () => initial),
  };
}

const noop = () => () => {};
/** False during the server render and the hydration pass, true afterwards. */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}
