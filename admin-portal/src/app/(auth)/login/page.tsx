"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";

import { Logo } from "@/components/layout/Logo";
import { Button, Checkbox } from "@/components/ui";

/** W1 — Login: email + password, then optional OTP to the registered mobile (AUTH-06). */
export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<"password" | "otp">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [otp, setOtp] = useState<string[]>(Array(6).fill(""));
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  function submitPassword(e: FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a valid work email.");
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    setError(null);
    setStep("otp");
  }

  function submitOtp(e: FormEvent) {
    e.preventDefault();
    if (otp.join("").length !== 6) return setError("Enter the 6-digit code.");
    router.push("/dashboard");
  }

  function setDigit(i: number, v: string) {
    const d = v.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[i] = d;
    setOtp(next);
    if (d && i < 5) boxes.current[i + 1]?.focus();
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-primary p-6">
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
          <Logo />
          <div className="flex flex-1 items-center justify-center py-10">
            <Illustration />
          </div>
          <div>
            <p className="text-[18px] font-semibold text-ink">No location, no attendance.</p>
            <p className="mt-1 max-w-sm text-[13.5px] text-muted">
              Every punch is verified inside an assigned geofence, from an approved phone, with a selfie.
            </p>
          </div>
          <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full text-primary/10" viewBox="0 0 600 160" preserveAspectRatio="none">
            <path d="M0 120 C120 40 220 160 340 90 S520 60 600 100 V160 H0Z" fill="currentColor" />
          </svg>
        </div>

        {/* Form side */}
        <div className="flex flex-col justify-center px-8 py-12 sm:px-14">
          <div className="md:hidden">
            <Logo className="mb-8" />
          </div>

          {step === "password" ? (
            <form onSubmit={submitPassword} noValidate>
              <h1 className="text-[30px] font-semibold tracking-tight text-ink">Sign in</h1>
              <p className="mt-1.5 text-[14px] text-muted">Welcome back. Sign in to the WorkTrack admin portal.</p>

              <div className="mt-10 space-y-6">
                <UnderlineField label="Email" icon={<Mail size={17} />}>
                  <input
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="h-11 w-full bg-transparent pl-7 text-[15px] placeholder:text-subtle focus:outline-none"
                  />
                </UnderlineField>
                <UnderlineField label="Password" icon={<Lock size={17} />}>
                  <input
                    type={show ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="h-11 w-full bg-transparent pl-7 pr-8 text-[15px] placeholder:text-subtle focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShow(!show)}
                    aria-label={show ? "Hide password" : "Show password"}
                    className="absolute right-0 top-1/2 -translate-y-1/2 text-subtle hover:text-ink"
                  >
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </UnderlineField>
              </div>

              {error && <p className="mt-4 rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p>}

              <div className="mt-6 flex items-center justify-between">
                <Checkbox checked={remember} onChange={setRemember} label={<span className="text-[13.5px] text-muted">Remember me</span>} />
                <button type="button" className="text-[13.5px] font-medium text-primary hover:underline">
                  Forgot password?
                </button>
              </div>

              <Button type="submit" size="lg" className="mt-8 w-full rounded-full">
                Sign in
              </Button>
              <p className="mt-6 text-center text-[12.5px] text-subtle">For Admin, HR and Manager accounts. Employees use the mobile app.</p>
            </form>
          ) : (
            <form onSubmit={submitOtp} noValidate>
              <button
                type="button"
                onClick={() => {
                  setStep("password");
                  setError(null);
                }}
                className="mb-6 flex items-center gap-1.5 text-[13.5px] font-medium text-muted hover:text-ink"
              >
                <ArrowLeft size={16} /> Back
              </button>
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
                <ShieldCheck size={24} />
              </span>
              <h1 className="mt-5 text-[28px] font-semibold tracking-tight">Verify it&apos;s you</h1>
              <p className="mt-1.5 text-[14px] text-muted">
                We sent a 6-digit code to your registered mobile <span className="font-medium text-ink">+91 ••••• ••210</span>.
              </p>
              <div className="mt-8 flex gap-2.5">
                {otp.map((d, i) => (
                  <input
                    key={i}
                    ref={(el) => {
                      boxes.current[i] = el;
                    }}
                    value={d}
                    inputMode="numeric"
                    aria-label={`Digit ${i + 1}`}
                    onChange={(e) => setDigit(i, e.target.value)}
                    onKeyDown={(e) => e.key === "Backspace" && !d && i > 0 && boxes.current[i - 1]?.focus()}
                    className="h-14 w-12 rounded-[var(--radius-control)] border border-line-strong text-center text-[22px] font-semibold focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                  />
                ))}
              </div>
              {error && <p className="mt-4 rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p>}
              <p className="mt-5 text-[13px] text-muted">
                Didn&apos;t get it? <span className="text-subtle">Resend in 0:60</span>
              </p>
              <Button type="submit" size="lg" className="mt-8 w-full rounded-full">
                Verify and continue
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function UnderlineField({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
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
