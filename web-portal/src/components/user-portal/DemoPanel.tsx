"use client";

import { FlaskConical, RotateCcw, X } from "lucide-react";
import { useState } from "react";

import { Toggle } from "@/components/shared/ui";
import { cn } from "@/lib/cn";
import { resetToday } from "@/lib/user-portal/mock-api";
import { bumpRefresh, DEMO_MODE, demoStore, type LocationScenario } from "@/lib/user-portal/store";

const LOCATIONS: { value: LocationScenario; label: string }[] = [
  { value: "inside", label: "Inside my site" },
  { value: "outside", label: "Outside (≈340 m)" },
  { value: "low-accuracy", label: "Weak GPS (±120 m)" },
  { value: "off", label: "Location OFF" },
  { value: "denied", label: "Permission denied" },
  { value: "real", label: "Real GPS" },
];

/**
 * Mock-API controls so every state can be tried without the backend or a trip to the site.
 * Not shown when NEXT_PUBLIC_USE_MOCK_API=false.
 */
export function DemoPanel() {
  const [open, setOpen] = useState(false);
  const demo = demoStore.use();
  if (!DEMO_MODE) return null;

  const update = (patch: Partial<typeof demo>) => {
    demoStore.set({ ...demo, ...patch });
    bumpRefresh();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn("fixed bottom-[84px] right-4 z-30 flex h-10 lg:bottom-6 lg:right-6 items-center gap-1.5 rounded-full bg-navy px-3.5 text-[12.5px] font-semibold text-white shadow-lg hover:bg-navy/90")}
      >
        <FlaskConical size={15} /> Demo
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center sm:p-4" onMouseDown={() => setOpen(false)}>
          <div
            role="dialog"
            aria-label="Demo controls"
            className="w-full max-w-[480px] rounded-t-[20px] bg-white px-5 pb-6 pt-3 shadow-xl sm:rounded-[20px]"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-strong" />
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[16px] font-semibold">Demo controls</h3>
                <p className="text-[12.5px] text-muted">Mock API only. Pick what the phone and server should report.</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded-md p-1.5 text-muted hover:bg-porcelain">
                <X size={18} />
              </button>
            </div>

            <p className="mb-2 mt-5 text-[12px] font-semibold uppercase tracking-wide text-muted">Location</p>
            <div className="grid grid-cols-2 gap-2">
              {LOCATIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => update({ location: o.value })}
                  className={cn(
                    "h-10 rounded-[var(--radius-control)] border px-3 text-left text-[13px] font-medium",
                    demo.location === o.value ? "border-primary bg-primary-soft text-primary" : "border-line-strong text-ink hover:bg-porcelain",
                  )}
                >
                  {o.label}
                </button>
              ))}
            </div>

            <p className="mb-2 mt-5 text-[12px] font-semibold uppercase tracking-wide text-muted">This device</p>
            <div className="grid grid-cols-2 gap-2">
              {(["APPROVED", "PENDING"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => update({ device: d })}
                  className={cn(
                    "h-10 rounded-[var(--radius-control)] border px-3 text-left text-[13px] font-medium",
                    demo.device === d ? "border-primary bg-primary-soft text-primary" : "border-line-strong text-ink hover:bg-porcelain",
                  )}
                >
                  {d === "APPROVED" ? "Approved" : "Pending approval"}
                </button>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
              <Toggle
                checked={demo.enforceShiftWindow}
                onChange={(v) => update({ enforceShiftWindow: v })}
                label={<span className="text-[13px]">Enforce shift window</span>}
              />
              <button
                type="button"
                onClick={() => {
                  resetToday();
                  bumpRefresh();
                  setOpen(false);
                }}
                className="flex items-center gap-1.5 text-[13px] font-medium text-danger hover:underline"
              >
                <RotateCcw size={14} /> Reset today
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
