import { cn } from "@/lib/cn";

/** Placeholder for a punch selfie (real image comes from a 5-minute signed URL, BRD SLF-04). */
export function SelfieThumb({ name, size = 36, className }: { name: string; size?: number; className?: string }) {
  const hue = (name.length * 37) % 360;
  return (
    <span
      className={cn("block shrink-0 overflow-hidden rounded-md ring-1 ring-line", className)}
      style={{ width: size, height: size, background: `linear-gradient(160deg, hsl(${hue} 45% 82%), hsl(${hue} 35% 62%))` }}
      title="Selfie"
    >
      <svg viewBox="0 0 36 36" className="h-full w-full text-white/90">
        <circle cx="18" cy="14" r="6" fill="currentColor" />
        <path d="M6 36c1-8 6-12 12-12s11 4 12 12" fill="currentColor" />
      </svg>
    </span>
  );
}
