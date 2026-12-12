"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Eye, EyeOff, Info, Loader2, Lock, Mail, ShieldCheck } from "lucide-react";

import { AuthShell, OtpBoxes, UnderlineField } from "@/components/shared/auth/AuthShell";
import { Button, Checkbox } from "@/components/shared/ui";
import { ApiError, authErrorMessage, isMfaChallenge, type LoginResponse } from "@/lib/api";
import { adminSessionStore, otpLogin, passwordLogin, startAdminSession } from "@/lib/admin-portal/session";
import { useHydrated } from "@/lib/local-store";

/** Only same-site paths, so ?next= can't send people to another website. */
function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") && !next.startsWith("/login") ? next : "/dashboard";
}

/**
 * W1 — Admin / HR login (attendance-backend POST /auth/login). Email + password; when the
 * account has the OTP step on, a code goes to the registered mobile (POST /auth/login/otp).
 */
export default function AdminLoginPage() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const hydrated = useHydrated();
  const session = adminSessionStore.use();

  const [step, setStep] = useState<"password" | "otp">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgot, setForgot] = useState(false);
  const [otp, setOtp] = useState<string[]>(Array(6).fill(""));
  const [mfaToken, setMfaToken] = useState("");
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(0);

  // Already signed in (e.g. opened the login page from a bookmark): go straight in.
  useEffect(() => {
    if (hydrated && session && !busy) router.replace(next);
  }, [hydrated, session, busy, next, router]);

  useEffect(() => {
    if (step !== "otp") return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [step]);

  function finish(res: Exclude<LoginResponse, { mfa_required: true }>) {
    startAdminSession(res, remember);
    router.replace(next);
  }

  /** POST /auth/login. Also used to resend the code: the backend has no separate resend call. */
  async function signIn() {
    setBusy(true);
    setError(null);
    try {
      const res = await passwordLogin(email, password);
      if (isMfaChallenge(res)) {
        setMfaToken(res.mfa_token);
        setResendAt(Date.now() + res.resend_after * 1000);
        setNow(Date.now());
        setOtp(Array(6).fill(""));
        setStep("otp");
        setBusy(false);
      } else {
        finish(res);
      }
    } catch (e) {
      setError(authErrorMessage(e));
      setBusy(false);
    }
  }

  function submitPassword(e: FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Enter a valid work email.");
    if (!password) return setError("Enter your password.");
    void signIn();
  }

  async function submitOtp(e: FormEvent) {
    e.preventDefault();
    const code = otp.join("");
    if (code.length !== 6) return setError("Enter the 6-digit code.");
    setBusy(true);
    setError(null);
    try {
      finish(await otpLogin(mfaToken, code));
    } catch (err) {
      setBusy(false);
      setOtp(Array(6).fill(""));
      // The OTP step lasts 5 minutes and is single use: start again from the password.
      if (err instanceof ApiError && (err.code === "OTP_EXPIRED" || err.code === "UNAUTHORIZED")) {
        setStep("password");
        setPassword("");
      }
      setError(authErrorMessage(err));
    }
  }

  const resendIn = Math.max(0, Math.ceil((resendAt - now) / 1000));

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
                autoFocus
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

          {error && (
            <p role="alert" className="mt-4 rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger">
              {error}
            </p>
          )}

          <div className="mt-6 flex items-center justify-between">
            <Checkbox checked={remember} onChange={setRemember} label={<span className="text-[13.5px] text-muted">Remember me</span>} />
            <button type="button" onClick={() => setForgot(!forgot)} className="text-[13.5px] font-medium text-primary hover:underline">
              Forgot password?
            </button>
          </div>
          {forgot && (
            <p className="mt-3 flex gap-2 rounded-md bg-primary-soft px-3 py-2 text-[12.5px] leading-[18px] text-navy">
              <Info size={15} className="mt-px shrink-0" />
              Ask a Super Admin to reset your password. Self-service reset isn&apos;t available yet.
            </p>
          )}

          <Button type="submit" size="lg" className="mt-8 w-full rounded-full" disabled={busy}>
            {busy && <Loader2 size={18} className="animate-spin" />} Sign in
          </Button>
          <p className="mt-6 text-center text-[12.5px] text-subtle">
            For Super Admin and Admin accounts. Employee?{" "}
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
            We sent a 6-digit code to the mobile number registered for <span className="font-medium text-ink">{email.trim()}</span>. It
            expires in 5 minutes.
          </p>
          <div className="mt-8">
            <OtpBoxes value={otp} onChange={setOtp} disabled={busy} />
          </div>
          {error && (
            <p role="alert" className="mt-4 rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger">
              {error}
            </p>
          )}
          <p className="mt-5 text-[13px] text-muted">
            Didn&apos;t get it?{" "}
            {resendIn > 0 ? (
              <span className="text-subtle">
                Resend in {Math.floor(resendIn / 60)}:{String(resendIn % 60).padStart(2, "0")}
              </span>
            ) : (
              <button type="button" onClick={() => void signIn()} disabled={busy} className="font-medium text-primary hover:underline">
                Resend code
              </button>
            )}
          </p>
          <Button type="submit" size="lg" className="mt-8 w-full rounded-full" disabled={busy}>
            {busy && <Loader2 size={18} className="animate-spin" />} Verify and continue
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
