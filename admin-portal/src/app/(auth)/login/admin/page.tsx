"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";

import { AuthShell, OtpBoxes, UnderlineField } from "@/components/auth/AuthShell";
import { Button, Checkbox } from "@/components/ui";

/** W1 — Admin / HR login: email + password, then optional OTP to the registered mobile (AUTH-06). */
export default function AdminLoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<"password" | "otp">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [otp, setOtp] = useState<string[]>(Array(6).fill(""));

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

  return (
    <AuthShell>
          {step === "password" ? (
        <form onSubmit={submitPassword} noValidate>
          <Link href="/login" className="mb-6 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-muted hover:text-ink">
            <ArrowLeft size={16} /> All sign-in options
          </Link>
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-primary">Admin / HR</p>
          <h1 className="mt-1 text-[30px] font-semibold tracking-tight text-ink">Sign in</h1>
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
          <p className="mt-6 text-center text-[12.5px] text-subtle">
            For Admin, HR and Manager accounts. Employee?{" "}
            <Link href="/login/employee" className="font-medium text-primary hover:underline">
              Sign in with your mobile number
            </Link>
          </p>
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
          <div className="mt-8">
            <OtpBoxes value={otp} onChange={setOtp} />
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
    </AuthShell>
  );
}
