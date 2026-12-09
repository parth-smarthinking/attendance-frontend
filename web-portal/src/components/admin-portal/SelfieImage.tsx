"use client";

import { useEffect, useState } from "react";

import { SelfieThumb } from "@/components/shared/ui/SelfieThumb";
import { signedUrl } from "@/lib/admin-portal/api";
import { cn } from "@/lib/cn";

/** Signed links last 5 minutes; reuse one for 4 so lists don't ask again for every row render. */
const cache = new Map<string, { url: Promise<string>; at: number }>();
function urlFor(key: string) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 4 * 60_000) return hit.url;
  const url = signedUrl(key);
  cache.set(key, { url, at: Date.now() });
  url.catch(() => cache.delete(key));
  return url;
}

/**
 * A punch selfie from private storage (BRD SLF-04: shown through a short-lived signed link).
 * Shows the placeholder while loading, when there's no selfie, or when retention deleted it.
 */
export function SelfieImage({
  storageKey,
  url: givenUrl,
  name,
  size = 36,
  className,
}: {
  storageKey?: string | null;
  /** Already-signed link (the day detail returns one). */
  url?: string | null;
  name: string;
  size?: number;
  className?: string;
}) {
  const [loaded, setLoaded] = useState<{ key: string; url: string } | null>(null);
  useEffect(() => {
    if (givenUrl || !storageKey) return;
    let live = true;
    urlFor(storageKey).then(
      (url) => live && setLoaded({ key: storageKey, url }),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [storageKey, givenUrl]);

  const src = givenUrl ?? (loaded && loaded.key === storageKey ? loaded.url : null);
  if (!src) return <SelfieThumb name={name} size={size} className={className} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- signed MinIO link, not an optimisable asset
    <img
      src={src}
      alt={`Selfie of ${name}`}
      width={size}
      height={size}
      className={cn("block shrink-0 rounded-md object-cover ring-1 ring-line", className)}
      style={{ width: size, height: size }}
    />
  );
}
