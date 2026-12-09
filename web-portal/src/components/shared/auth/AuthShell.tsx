"use client";

import { useRef, type ReactNode } from "react";

import { Logo } from "@/components/shared/layout/Logo";

/** Branded two-column card used by every sign-in screen (W1, M2, M3). */
export function AuthShell({ children, tagline }: { children: ReactNode; tagline?: string }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-primary p-4 sm:p-6">
      {/* background shapes */}
      <div className="pointer-events-none absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full border-[90px] border-white/[0.06]" />
      <div className="pointer-events-none absolute -bottom-56 -right-32 h-[620px] w-[620px] rounded-full bg-navy/30" />
      <div
        className="pointer-events-none absolute right-16 top-10 h-64 w-64 opacity-30"
        style={{ backgroundImage: "radial-gradient(#fff 1.5px, transparent 1.5px)", backgroundSize: "22px 22px" }}
      />

      <div className="relative grid w-full max-w-[1120px] overflow-hidden rounded-[20px] bg-white shadow-2xl md:grid-cols-[1.1fr_1fr]">
        {/* Illustration side */}
        <div className="relative hidden flex-col bg-[#eef3fc] p-10 md:flex">
          <Logo tagline={tagline} />
          <div className="flex flex-1 items-center justify-center py-10">
            <Illustration />
          </div>
          <div>
            <p className="text-[18px] font-semibold text-ink">No location, no attendance.</p>
            <p className="mt-1 max-w-sm text-[13.5px] text-muted">
              Every punch is verified inside an assigned geofence, from an approved device, with a selfie.
            </p>
          </div>
          <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full text-primary/10" viewBox="0 0 600 160" preserveAspectRatio="none">
            <path d="M0 120 C120 40 220 160 340 90 S520 60 600 100 V160 H0Z" fill="currentColor" />
          </svg>
        </div>

        {/* Form side */}
        <div className="flex min-h-[560px] flex-col justify-center px-6 py-10 sm:px-14 sm:py-12">
          <div className="md:hidden">
            <Logo className="mb-8" tagline={tagline} />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

export function UnderlineField({ label, icon, children }: { label: string; icon: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-[13.5px] font-medium text-ink">{label}</span>
      <span className="relative mt-1 flex items-center border-b border-line-strong focus-within:border-primary">
        <span className="absolute left-0 text-subtle">{icon}</span>
        {children}
      </span>
    </label>
  );
}

/** Six single-digit boxes with auto-advance, backspace and paste support. */
export function OtpBoxes({ value, onChange, disabled }: { value: string[]; onChange: (v: string[]) => void; disabled?: boolean }) {
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  function setDigit(i: number, v: string) {
    const digits = v.replace(/\D/g, "");
    if (digits.length > 1) {
      // pasted or autofilled code
      const next = [...value];
      digits.slice(0, 6 - i).split("").forEach((d, k) => (next[i + k] = d));
      onChange(next);
      boxes.current[Math.min(5, i + digits.length)]?.focus();
      return;
    }
    const next = [...value];
    next[i] = digits;
    onChange(next);
    if (digits && i < 5) boxes.current[i + 1]?.focus();
  }

  return (
    <div className="flex max-w-[340px] gap-2 sm:gap-2.5">
      {value.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            boxes.current[i] = el;
          }}
          value={d}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          autoFocus={i === 0}
          aria-label={`Digit ${i + 1}`}
          onChange={(e) => setDigit(i, e.target.value)}
          onKeyDown={(e) => e.key === "Backspace" && !d && i > 0 && boxes.current[i - 1]?.focus()}
          className="h-14 w-0 min-w-0 flex-1 rounded-[var(--radius-control)] border border-line-strong text-center text-[22px] font-semibold focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:bg-porcelain"
        />
      ))}
    </div>
  );
}

function Illustration() {
  return (
    <svg viewBox="0 0 420 300" className="w-full max-w-[420px]" aria-hidden>
      <ellipse cx="210" cy="272" rx="170" ry="12" fill="#d9e4f7" />
      {/* monitor */}
      <rect x="60" y="60" width="210" height="140" rx="10" fill="#173b75" />
      <rect x="70" y="70" width="190" height="120" rx="4" fill="#fff" />
      <rect x="140" y="200" width="50" height="40" fill="#173b75" />
      <rect x="115" y="238" width="100" height="10" rx="5" fill="#173b75" />
      {/* map inside monitor */}
      <rect x="80" y="80" width="170" height="100" rx="4" fill="#eef3fc" />
      <path d="M80 140 Q130 110 170 135 T250 120" stroke="#c9d7f0" strokeWidth="6" fill="none" />
      <circle cx="165" cy="128" r="34" fill="#2864c5" fillOpacity=".12" stroke="#2864c5" strokeWidth="2" strokeDasharray="5 4" />
      <path d="M165 100c-8 0-14 6-14 14 0 10 14 24 14 24s14-14 14-24c0-8-6-14-14-14Z" fill="#2864c5" />
      <circle cx="165" cy="114" r="5" fill="#fff" />
      <rect x="88" y="88" width="46" height="6" rx="3" fill="#c9d7f0" />
      <rect x="88" y="98" width="30" height="6" rx="3" fill="#dfe8f7" />
      {/* phone */}
      <rect x="280" y="90" width="80" height="150" rx="12" fill="#173b75" />
      <rect x="287" y="100" width="66" height="128" rx="6" fill="#fff" />
      <circle cx="320" cy="135" r="18" fill="#e3f6ef" />
      <path d="m311 135 6 6 12-12" stroke="#16a477" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="297" y="165" width="46" height="6" rx="3" fill="#dfe8f7" />
      <rect x="297" y="176" width="34" height="6" rx="3" fill="#dfe8f7" />
      <rect x="297" y="198" width="46" height="18" rx="9" fill="#2864c5" />
      {/* shield */}
      <path d="M330 40l28 10v20c0 18-12 30-28 36-16-6-28-18-28-36V50l28-10Z" fill="#e9a23b" />
      <path d="m319 72 8 8 14-15" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* leaves */}
      <path d="M40 250c-6-30 6-58 26-70-2 26-10 50-26 70Z" fill="#2864c5" fillOpacity=".55" />
      <path d="M46 252c12-24 34-36 56-34-14 18-32 30-56 34Z" fill="#2864c5" fillOpacity=".35" />
      {/* sparkles */}
      <circle cx="40" cy="70" r="5" fill="none" stroke="#e9a23b" strokeWidth="2" />
      <circle cx="390" cy="200" r="5" fill="none" stroke="#2864c5" strokeWidth="2" />
      <path d="M380 30v12M374 36h12" stroke="#2864c5" strokeWidth="2" />
      <path d="M28 120v10M23 125h10" stroke="#e9a23b" strokeWidth="2" />
    </svg>
  );
}
