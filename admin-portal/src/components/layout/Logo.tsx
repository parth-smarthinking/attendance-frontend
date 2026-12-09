import { cn } from "@/lib/cn";

export function Logo({ className, light, tagline = "Admin" }: { className?: string; light?: boolean; tagline?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-primary text-white shadow-sm">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11Z" />
          <path d="m9.5 10 1.8 1.8L14.8 8.3" />
        </svg>
      </span>
      <span className="leading-tight">
        <span className={cn("block text-[16px] font-bold tracking-tight", light ? "text-white" : "text-ink")}>WorkTrack</span>
        <span className={cn("block text-[11px] font-medium uppercase tracking-[0.12em]", light ? "text-white/70" : "text-subtle")}>{tagline}</span>
      </span>
    </span>
  );
}
