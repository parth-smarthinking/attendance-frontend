import { useState } from 'react';

/**
 * A form's error message that clears itself as soon as any of `inputs` changes,
 * so "Add a short reason." does not stay on screen after the reason is typed.
 */
export function useFormError(inputs: readonly unknown[]) {
  const [error, setError] = useState<string | null>(null);
  const key = JSON.stringify(inputs);
  const [seenKey, setSeenKey] = useState(key);
  if (seenKey !== key) {
    // Adjusting state while rendering (React's pattern for "reset when a prop changes").
    setSeenKey(key);
    if (error !== null) setError(null);
  }
  return [error, setError] as const;
}
