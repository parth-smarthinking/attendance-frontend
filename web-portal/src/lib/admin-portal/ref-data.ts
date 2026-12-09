"use client";

import { useSyncExternalStore } from "react";

import { fromDepartment, fromShift, fromSite, type DepartmentDto, type ShiftDto, type SiteDto } from "@/lib/api";
import type { Department, Shift, Site } from "@/lib/types";
import { useAsync } from "@/lib/use-async";

import { adminApi } from "./session";

/**
 * Departments, sites and shifts: small lists used for dropdowns, filters and showing names next
 * to ids. Loaded once and shared by every page; any create / edit calls invalidateRefData().
 */
export interface RefData {
  departments: Department[];
  sites: Site[];
  shifts: Shift[];
  deptById: (id: string | null | undefined) => Department | undefined;
  siteById: (id: string | null | undefined) => Site | undefined;
  shiftById: (id: string | null | undefined) => Shift | undefined;
}

let version = 0;
let cache: { version: number; promise: Promise<RefData> } | null = null;
const listeners = new Set<() => void>();

function byId<T extends { id: string }>(list: T[]) {
  const m = new Map(list.map((x) => [x.id, x]));
  return (id: string | null | undefined) => (id ? m.get(id) : undefined);
}

export function loadRefData(): Promise<RefData> {
  if (cache?.version === version) return cache.promise;
  const promise = Promise.all([
    adminApi.all<DepartmentDto>("/departments"),
    adminApi.all<SiteDto>("/sites"),
    adminApi.all<ShiftDto>("/shifts"),
  ]).then(([d, s, sh]) => {
    const departments = d.map(fromDepartment);
    const sites = s.map(fromSite);
    const shifts = sh.map(fromShift);
    return { departments, sites, shifts, deptById: byId(departments), siteById: byId(sites), shiftById: byId(shifts) };
  });
  // A failed load must not stick: the next caller tries again.
  promise.catch(() => {
    if (cache?.promise === promise) cache = null;
  });
  cache = { version, promise };
  return promise;
}

/** Call after creating or editing a department, site or shift. */
export function invalidateRefData() {
  version += 1;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

const EMPTY: RefData = {
  departments: [],
  sites: [],
  shifts: [],
  deptById: () => undefined,
  siteById: () => undefined,
  shiftById: () => undefined,
};

/** Reference lists for the current page; reloads after invalidateRefData(). */
export function useRefData() {
  const v = useSyncExternalStore(subscribe, () => version, () => 0);
  const { data, error, loading } = useAsync(loadRefData, [v]);
  return { ...(data ?? EMPTY), ready: !!data, error, loading };
}
