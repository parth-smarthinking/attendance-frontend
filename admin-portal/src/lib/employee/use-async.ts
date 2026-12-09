"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Load data from an async call whenever `deps` change; `reload()` refetches.
 * Keeps the last data while a new request runs; stale responses are ignored.
 */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [reqId, setReqId] = useState(0);
  const key = JSON.stringify([reqId, ...deps]);
  const [result, setResult] = useState<{ key: string | null; data: T | null; error: Error | null }>({ key: null, data: null, error: null });
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });

  useEffect(() => {
    let live = true;
    fnRef.current().then(
      (data) => live && setResult({ key, data, error: null }),
      (error: Error) => live && setResult((r) => ({ key, data: r.data, error })),
    );
    return () => {
      live = false;
    };
  }, [key]);

  const reload = useCallback(() => setReqId((r) => r + 1), []);
  return { data: result.data, error: result.error, loading: result.key !== key, reload };
}
