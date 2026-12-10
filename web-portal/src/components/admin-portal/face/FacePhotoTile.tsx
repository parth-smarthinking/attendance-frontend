import type { ReactNode } from "react";

import { cn } from "@/lib/cn";
import type { FacePose } from "@/lib/types";

import { POSE_META } from "./face-utils";

/**
 * One of the 3 reference photos. `url` undefined = empty slot; null = stored, but no image to show
 * (the placeholder is drawn instead).
 */
export function FacePhotoTile({
  pose,
  url,
  name,
  footer,
  className,
  children,
}: {
  pose: FacePose;
  url?: string | null;
  name: string;
  footer?: ReactNode;
  className?: string;
  /** Replaces the photo area (e.g. the upload states in the enrol popup). */
  children?: ReactNode;
}) {
  const meta = POSE_META[pose];
  return (
    <figure className="min-w-0">
      <div className={cn("relative aspect-square overflow-hidden rounded-[var(--radius-control)] border border-line bg-porcelain", className)}>
        {children ??
          (url ? (
            // eslint-disable-next-line @next/next/no-img-element -- signed storage link / local preview, not an optimisable asset
            <img src={url} alt={`${meta.label} photo of ${name}`} className="h-full w-full object-cover" />
          ) : url === null ? (
            <FacePlaceholder name={name} />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-[13px] text-subtle">No photo</span>
          ))}
      </div>
      <figcaption className="mt-2">
        <span className="block text-[13.5px] font-medium text-ink">{meta.label}</span>
        <span className="block text-[12px] text-muted">{footer ?? meta.hint}</span>
      </figcaption>
    </figure>
  );
}

function FacePlaceholder({ name }: { name: string }) {
  const hue = (name.length * 37) % 360;
  return (
    <span
      className="block h-full w-full"
      style={{ background: `linear-gradient(160deg, hsl(${hue} 45% 82%), hsl(${hue} 35% 62%))` }}
      title="Stored photo"
    >
      <svg viewBox="0 0 36 36" className="h-full w-full text-white/90">
        <circle cx="18" cy="14" r="6" fill="currentColor" />
        <path d="M6 36c1-8 6-12 12-12s11 4 12 12" fill="currentColor" />
      </svg>
    </span>
  );
}
