"use client";

/**
 * The department picked in the top bar. Every list page reads and writes the same value, so a
 * department chosen on one page stays applied on the others (and after a refresh) until cleared.
 */

import { useCallback } from "react";

import { createStore, useHydrated } from "@/lib/local-store";

export const deptScopeStore = createStore<{ id: string }>("wt.admin.dept", { id: "" });

/** [departmentId or "", setter]. "" means all departments. Drop-in for useState(""). */
export function useDeptScope(): [string, (id: string) => void] {
  const hydrated = useHydrated();
  const { id } = deptScopeStore.use();
  const set = useCallback((next: string) => deptScopeStore.set({ id: next }), []);
  return [hydrated ? id : "", set];
}
