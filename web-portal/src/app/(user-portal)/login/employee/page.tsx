"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Loader2, MessageSquareText, Phone } from "lucide-react";

import { AuthShell, OtpBoxes } from "@/components/shared/auth/AuthShell";
import { Button } from "@/components/shared/ui";
import { GuidedFaceCapture } from "@/components/user-portal/GuidedFaceCapture";
import { authErrorMessage, isApiError, type FaceChallengeDto } from "@/lib/api";
import { employeeNext, sendOtp, startEmployeeSession, verifyOtp, WEB_APP_VERSION } from "@/lib/user-portal/auth";
import { startSignInFace, submitSignInFace } from "@/lib/user-portal/face";
import { describeBrowser, getDeviceUid } from "@/lib/user-portal/store";

/** M2 + M3 — Employee login: mobile number, 3 face photos the first time in this browser, then a 6-digit code (AUTH-01…04). */
export default function EmployeeLoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "face" | "otp">("phone");
  const [challenge, setChallenge] = useState<FaceChallengeDto | null>(null);
  const [digits, setDigits] = useState("");
  const [otp, setOtp] = useState<string[]>(Array(6).fill(""));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(0);

  const phone = `+91${digits}`;
  const masked = `+91 ${digits.slice(0, 2)}••• ••${digits.slice(-3)}`;
  const secondsLeft = Math.max(0, Math.ceil((resendAt - now) / 1000));

  // 60 s resend timer (AUTH-03)
  useEffect(() => {
    if (step !== "otp") return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [step]);

  async function requestOtp() {
    setBusy(true);
    setError(null);
    try {
      const res = await sendOtp(phone);
      setResendAt(Date.now() + res.resend_after * 1000);
      setNow(Date.now());
      setOtp(Array(6).fill(""));
      setStep("otp");
    } catch (e) {
      setError(authErrorMessage(e, "Couldn't send the code. Check your connection."));
    } finally {
      setBusy(false);
    }
  }

  /** After the number: the face step if this browser needs it, otherwise the code. */
  async function begin(message: string | null = null) {
    setBusy(true);
    setError(null);
    try {
      const next = await startSignInFace(phone);
      if (next.step === "OTP") return await requestOtp();
      setChallenge(next);
      setStep("face");
      setError(message);
    } catch (e) {
      setStep("phone");
      setError(authErrorMessage(e, "Couldn't start the sign-in. Check your connection."));
    } finally {
      setBusy(false);
    }
  }

  async function submitFace(photos: Blob[]) {
    if (!challenge) return;
    await submitSignInFace(phone, challenge.challenge_id, photos);
    // The face step is remembered: if the code can't be sent, Continue goes straight to it.
    setStep("phone");
    await requestOtp();
  }

  function submitPhone(e: FormEvent) {
    e.preventDefault();
    if (!/^[6-9]\d{9}$/.test(digits)) return setError("Enter your 10-digit mobile number.");
    void begin();
  }

  async function submitOtp(e: FormEvent) {
    e.preventDefault();
    const code = otp.join("");
    if (code.length !== 6) return setError("Enter the 6-digit code.");
    setBusy(true);
    setError(null);
    try {
      const { os } = describeBrowser();
      const res = await verifyOtp({
        phone,
        otp: code,
        device: {
          device_uid: getDeviceUid(),
          platform: "WEB",
          model: describeBrowser().label,
          os_version: os,
          app_version: WEB_APP_VERSION,
          is_rooted: false,
          is_emulator: false,
        },
      });
      startEmployeeSession(res, phone);
      const next = employeeNext();
      const keep = next === "/me" ? "" : `?next=${encodeURIComponent(next)}`;
      router.replace(res.device_status === "APPROVED" ? `/me/location${keep}` : "/me/device-pending");
    } catch (err) {
      if (isApiError(err) && (err.code === "FACE_MISMATCH" || err.code === "FACE_NOT_VERIFIED")) return void begin(`${err.message}. Take the face photos again.`);
      setError(authErrorMessage(err, "Couldn't verify the code. Check your connection."));
      setOtp(Array(6).fill(""));
      setBusy(false);
    }
  }

  return (
    <AuthShell tagline="Attendance">
      {step === "phone" ? (
        <form onSubmit={submitPhone} noValidate>
          <Link href="/login" className="mb-6 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-muted hover:text-ink">
            <ArrowLeft size={16} /> All sign-in options
          </Link>
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-primary">Employee</p>
          <h1 className="mt-1 text-[30px] font-semibold tracking-tight text-ink">Sign in</h1>
          <p className="mt-1.5 text-[14px] text-muted">Enter your registered mobile number. The first time in this browser, you also take 3 photos of your face.</p>

          <label className="mt-10 block">
            <span className="text-[13.5px] font-medium text-ink">Mobile number</span>
            <span className="mt-1 flex items-center gap-3 border-b border-line-strong focus-within:border-primary">
              <Phone size={17} className="text-subtle" />
              <span className="text-[15px] font-medium text-ink">+91</span>
              <span className="h-5 w-px bg-line-strong" />
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                autoFocus
                value={digits}
                onChange={(e) => setDigits(e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="98765 43210"
                className="h-11 w-full bg-transparent text-[16px] tracking-wide placeholder:text-subtle focus:outline-none"
              />
            </span>
          </label>

          {error && <p className="mt-4 rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p>}

          <Button type="submit" size="lg" className="mt-10 w-full rounded-full" disabled={busy}>
            {busy && <Loader2 size={18} className="animate-spin" />} Continue
          </Button>

        </form>
      ) : step === "face" && challenge ? (
        <div>
          <button
            type="button"
            onClick={() => {
              setStep("phone");
              setError(null);
            }}
            className="mb-4 flex items-center gap-1.5 text-[13.5px] font-medium text-muted hover:text-ink"
          >
            <ArrowLeft size={16} /> Change number
          </button>
          <h1 className="text-[26px] font-semibold tracking-tight">Verify your face</h1>
          <p className="mb-5 mt-1 text-[14px] text-muted">Take 3 photos. Then you get a 6-digit code.</p>
          {error && <p className="mb-4 rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p>}
          <GuidedFaceCapture
            key={challenge.challenge_id}
            steps={challenge.steps}
            onSubmit={submitFace}
            onExpired={() => void begin("That took too long. Take the 3 photos again.")}
          />
        </div>
      ) : (
        <form onSubmit={submitOtp} noValidate>
          <button
            type="button"
            onClick={() => {
              setStep("phone");
              setError(null);
            }}
            className="mb-6 flex items-center gap-1.5 text-[13.5px] font-medium text-muted hover:text-ink"
          >
            <ArrowLeft size={16} /> Change number
          </button>
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
            <MessageSquareText size={24} />
          </span>
          <h1 className="mt-5 text-[28px] font-semibold tracking-tight">Enter the code</h1>
          {/* AUTH-04: the same words whether or not the number is registered */}
          <p className="mt-1.5 text-[14px] text-muted">
            If <span className="font-medium text-ink">{masked}</span> is registered, a 6-digit code was sent as a notification to your registered phone. It expires in 5 minutes.
          </p>
          <div className="mt-8">
            <OtpBoxes value={otp} onChange={setOtp} disabled={busy} />
          </div>
          {error && <p className="mt-4 rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p>}
          <p className="mt-5 text-[13px] text-muted">
            Didn&apos;t get it?{" "}
            {secondsLeft > 0 ? (
              <span className="text-subtle">Resend in 0:{String(secondsLeft).padStart(2, "0")}</span>
            ) : (
              <button type="button" onClick={requestOtp} disabled={busy} className="font-medium text-primary hover:underline">
                Resend code
              </button>
            )}
          </p>
          <Button type="submit" size="lg" className="mt-8 w-full rounded-full" disabled={busy}>
            {busy && <Loader2 size={18} className="animate-spin" />} Verify and sign in
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
