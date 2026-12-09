"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Camera,
  CameraOff,
  CircleCheck,
  Clock3,
  ListChecks,
  Loader2,
  LocateOff,
  MapPin,
  Navigation,
  RefreshCcw,
  ShieldAlert,
  SignalLow,
  Smartphone,
  TriangleAlert,
  UserRoundX,
} from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Button, Card, CardHeader, KeyValue } from "@/components/shared/ui";
import { cn } from "@/lib/cn";
import type { MeTodayResponse, PunchResponse } from "@/lib/api";
import { getFreshFix, type LocationState } from "@/lib/user-portal/location";
import { ApiError, clientEvent, getToday, punch } from "@/lib/user-portal/mock-api";
import { DEMO_MODE, fmtHm, sessionStore } from "@/lib/user-portal/store";
import { fmtMinutes, fmtTime } from "@/lib/format";
import { EmployeeGate } from "@/components/user-portal/EmployeeShell";

type Phase =
  | { step: "loading" }
  | { step: "camera" }
  | { step: "preview"; blob: Blob; url: string }
  | { step: "submitting"; stage: "location" | "upload"; blob: Blob; url: string }
  | { step: "success"; res: PunchResponse }
  | { step: "blocked"; code: string; message: string; details: Record<string, unknown>; blob: Blob | null; url: string | null };

/** SLF-02: 720 px wide, JPEG quality 0.6 (≈80–150 KB). */
const MAX_W = 720;
const QUALITY = 0.6;

/** M7 — Selfie capture and punch submit (SLF-01, LOC-04/05, ATT-05…09). Front camera only, no gallery. */
export default function PunchPage() {
  return (
    <EmployeeGate>
      <PunchPageScreen />
    </EmployeeGate>
  );
}

function PunchPageScreen() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [today, setToday] = useState<MeTodayResponse | null>(null);
  const [phase, setPhase] = useState<Phase>({ step: "loading" });
  const [camError, setCamError] = useState<string | null>(null);
  const [camReady, setCamReady] = useState(false);
  const [camAttempt, setCamAttempt] = useState(0);

  const type = today?.state === "CHECKED_IN" ? "CHECK_OUT" : "CHECK_IN";
  const label = type === "CHECK_IN" ? "Check in" : "Check out";

  useEffect(() => {
    getToday().then((t) => {
      setToday(t);
      setPhase({ step: "camera" });
    });
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamReady(false);
  }, []);

  // Start the front camera whenever we are on the camera step.
  useEffect(() => {
    if (phase.step !== "camera") return;
    let cancelled = false;
    const start = navigator.mediaDevices?.getUserMedia
      ? navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false })
      : Promise.reject(new DOMException("No camera API", "NotSupportedError"));
    start
      .then((stream) => {
        if (cancelled) return stream.getTracks().forEach((t) => t.stop());
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      })
      .catch((e: DOMException) => {
        if (cancelled) return;
        setCamError(
          e.name === "NotSupportedError"
            ? "This browser can't open the camera. Use Chrome or Safari on your phone (over HTTPS)."
            : e.name === "NotAllowedError"
            ? "Camera access is blocked. Allow the camera for this site in your browser settings, then try again."
            : e.name === "NotFoundError" || e.name === "OverconstrainedError"
              ? "No front camera was found on this device."
              : "The camera couldn't start. Close other apps using it and try again.",
        );
      });
    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [phase.step, camAttempt, stopCamera]);

  // Free object URLs when leaving a photo.
  const photoUrl = "url" in phase ? phase.url : null;
  useEffect(() => () => void (photoUrl && URL.revokeObjectURL(photoUrl)), [photoUrl]);

  function capture() {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const scale = Math.min(1, MAX_W / v.videoWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(v.videoWidth * scale);
    canvas.height = Math.round(v.videoHeight * scale);
    const ctx = canvas.getContext("2d")!;
    // Mirror like the preview, so the photo looks the way the employee saw it.
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        stopCamera();
        setPhase({ step: "preview", blob, url: URL.createObjectURL(blob) });
      },
      "image/jpeg",
      QUALITY,
    );
  }

  /** Demo only: a generated placeholder photo when this computer has no camera. */
  function demoSelfie() {
    const canvas = document.createElement("canvas");
    canvas.width = MAX_W;
    canvas.height = 960;
    const ctx = canvas.getContext("2d")!;
    const g = ctx.createLinearGradient(0, 0, 0, 960);
    g.addColorStop(0, "#dbe6f8");
    g.addColorStop(1, "#b9cbea");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, MAX_W, 960);
    ctx.fillStyle = "#2864c5";
    ctx.beginPath();
    ctx.arc(360, 400, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(360, 900, 280, 260, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "600 110px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const s = sessionStore.get();
    ctx.fillText((s?.fullName ?? "Me").split(" ").map((p) => p[0]).join("").slice(0, 2), 360, 405);
    ctx.font = "500 30px sans-serif";
    ctx.fillStyle = "#173b75";
    ctx.fillText("DEMO SELFIE", 360, 120);
    canvas.toBlob((blob) => blob && setPhase({ step: "preview", blob, url: URL.createObjectURL(blob) }), "image/jpeg", QUALITY);
  }

  async function submit(blob: Blob, url: string) {
    if (!today) return;
    setPhase({ step: "submitting", stage: "location", blob, url });
    let fix;
    try {
      fix = await getFreshFix(today.sites);
    } catch (e) {
      const st = e as LocationState;
      const event = st.kind === "denied" ? "PERMISSION_DENIED" : "LOCATION_OFF";
      void clientEvent({ event, attempt_type: type, device_time: new Date().toISOString(), details: {} });
      setPhase({
        step: "blocked",
        code: event,
        message: st.kind === "off" ? st.message : "Location access is blocked for this site.",
        details: {},
        blob,
        url,
      });
      return;
    }
    setPhase({ step: "submitting", stage: "upload", blob, url });
    try {
      const res = await punch(type, {
        idempotency_key: crypto.randomUUID(),
        latitude: fix.lat,
        longitude: fix.lng,
        accuracy_m: fix.accuracy,
        altitude_m: fix.altitude ?? undefined,
        location_time: new Date(fix.timestamp).toISOString(),
        device_time: new Date().toISOString(),
        // A browser can't detect mock GPS or root; the server checks the rest.
        is_mocked: false,
        provider: "browser",
        is_rooted: false,
        selfie: blob,
      });
      setPhase({ step: "success", res });
    } catch (e) {
      const err = e instanceof ApiError ? e : new ApiError("NETWORK_ERROR", "Couldn't reach the server. Check your internet and try again.");
      setPhase({ step: "blocked", code: err.code, message: err.message, details: err.details, blob, url });
    }
  }

  /* ------------------------------ views ------------------------------ */

  if (phase.step === "success") return <SuccessView res={phase.res} onDone={() => router.replace("/me")} />;
  if (phase.step === "blocked") {
    return (
      <BlockedView
        code={phase.code}
        message={phase.message}
        details={phase.details}
        onRetry={phase.blob && phase.url ? () => submit(phase.blob!, phase.url!) : undefined}
        onRetake={() => setPhase({ step: "camera" })}
      />
    );
  }

  if (today?.state === "CHECKED_OUT") {
    return (
      <Centered>
        <CircleCheck size={44} className="text-success" />
        <p className="mt-3 text-[18px] font-semibold">You&apos;ve already checked out today</p>
        <Link href="/me" className="mt-6 text-[14px] font-medium text-primary">
          Back to home
        </Link>
      </Centered>
    );
  }

  const submitting = phase.step === "submitting";

  return (
    <div>
      <PageHeader
        title={label}
        subtitle="Take a clear selfie with your face inside the oval, then confirm."
        breadcrumbs={[{ label: "Dashboard", href: "/me" }, { label }]}
        homeHref="/me"
        actions={
          <Button variant="secondary" onClick={() => router.push("/me")} disabled={submitting}>
            <ArrowLeft size={16} /> Back
          </Button>
        }
      />
      <div className="grid items-start gap-5 max-w-[1120px] lg:grid-cols-[minmax(0,1fr)_340px]">
    <div className="flex flex-col overflow-hidden rounded-[var(--radius-card)] bg-[#0d1626] pt-4 text-white shadow-[var(--shadow-card)]">
      <div className="relative mx-4 overflow-hidden rounded-[14px] bg-black">
        {phase.step === "camera" || phase.step === "loading" ? (
          camError ? (
            <div className="flex h-[min(60vh,460px)] flex-col items-center justify-center px-8 text-center">
              <CameraOff size={40} className="text-white/60" />
              <p className="mt-3 text-[15px] font-semibold">Camera unavailable</p>
              <p className="mt-1 text-[13px] text-white/70">{camError}</p>
              <Button variant="secondary" className="mt-5" onClick={() => {
                  setCamError(null);
                  setCamAttempt((a) => a + 1);
                }}>
                <RefreshCcw size={16} /> Try again
              </Button>
              {DEMO_MODE && (
                <button type="button" onClick={demoSelfie} className="mt-3 text-[13px] font-medium text-[#9cc0ff] hover:underline">
                  Demo: use a placeholder selfie
                </button>
              )}
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                onLoadedData={() => setCamReady(true)}
                className="h-[min(60vh,460px)] w-full -scale-x-100 object-cover"
              />
              {!camReady && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Loader2 className="animate-spin text-white/70" size={30} />
                </div>
              )}
              {/* face guide */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-[62%] w-[64%] rounded-[50%] border-[3px] border-dashed border-white/60 shadow-[0_0_0_9999px_rgb(0_0_0/0.35)]" />
              </div>
            </>
          )
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={phase.url} alt="Your selfie" className="h-[min(60vh,460px)] w-full object-cover" />
        )}

        {submitting && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-[2px]">
            <Loader2 size={38} className="animate-spin" />
            <p className="mt-3 text-[15px] font-semibold">{phase.stage === "location" ? "Getting your exact location…" : `Marking your ${label.toLowerCase()}…`}</p>
            <p className="mt-1 text-[12.5px] text-white/70">Don&apos;t close this page</p>
          </div>
        )}
      </div>

      <footer className="flex items-center justify-center gap-6 px-6 pb-6 pt-5">
        {phase.step === "camera" || phase.step === "loading" ? (
          <button
            type="button"
            onClick={capture}
            disabled={!camReady}
            aria-label="Take selfie"
            className="flex h-[76px] w-[76px] items-center justify-center rounded-full border-4 border-white/80 disabled:opacity-40"
          >
            <span className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-white text-[#0d1626]">
              <Camera size={26} />
            </span>
          </button>
        ) : (
          <>
            <Button
              variant="secondary"
              size="lg"
              disabled={submitting}
              onClick={() => setPhase({ step: "camera" })}
              className="flex-1 rounded-full border-white/30 bg-transparent text-white hover:bg-white/10"
            >
              <RefreshCcw size={17} /> Retake
            </Button>
            <Button
              variant={type === "CHECK_IN" ? "success" : "primary"}
              size="lg"
              disabled={submitting}
              onClick={() => phase.step === "preview" && submit(phase.blob, phase.url)}
              className={cn("flex-[1.4] rounded-full", type === "CHECK_OUT" && "bg-st-halfday hover:bg-st-halfday/90")}
            >
              <CircleCheck size={18} /> Confirm {label.toLowerCase()}
            </Button>
          </>
        )}
      </footer>
    </div>
        <StepsCard type={type} today={today} phase={phase.step} />
      </div>
    </div>
  );
}

/** Side panel: what happens on confirm (BRD SLF-01, LOC-04, ATT-09). */
function StepsCard({ type, today, phase }: { type: "CHECK_IN" | "CHECK_OUT"; today: MeTodayResponse | null; phase: Phase["step"] }) {
  const steps = [
    { title: "Take a selfie", text: "Front camera only. Gallery photos aren't accepted.", done: phase !== "camera" && phase !== "loading" },
    { title: "We read your location", text: "A fresh GPS reading is taken when you confirm.", done: false },
    { title: `${type === "CHECK_IN" ? "Check-in" : "Check-out"} is recorded`, text: "Server time is used, not your device's clock.", done: false },
  ];
  return (
    <Card>
      <CardHeader title="How it works" icon={<ListChecks size={18} />} />
      <ol className="space-y-4 p-5">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3">
            <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold", s.done ? "bg-success text-white" : "bg-primary-soft text-primary")}>
              {s.done ? <CircleCheck size={15} /> : i + 1}
            </span>
            <span>
              <span className="block text-[14px] font-semibold text-ink">{s.title}</span>
              <span className="block text-[12.5px] text-muted">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>
      {today?.shift && (
        <div className="space-y-1 border-t border-line px-5 py-3">
          <KeyValue label="Shift" value={`${today.shift.name} · ${fmtHm(today.shift.start)} – ${fmtHm(today.shift.end)}`} />
          {today.check_in_at && <KeyValue label="Checked in" value={fmtTime(today.check_in_at)} />}
        </div>
      )}
    </Card>
  );
}

/* ------------------------------ result screens ------------------------------ */

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <Card className="mx-auto mt-2 flex min-h-[70vh] max-w-[720px] flex-col items-center justify-center px-8 py-12 text-center">{children}</Card>
  );
}

/** ATT-09: time, site and status (On time / Late by X min). */
function SuccessView({ res, onDone }: { res: PunchResponse; onDone: () => void }) {
  const isIn = res.punch_type === "CHECK_IN";
  const late = res.late_minutes > 0 && res.status === "LATE";
  return (
    <Centered>
      <span className="flex h-24 w-24 items-center justify-center rounded-full bg-success-soft">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-success text-white">
          <CircleCheck size={34} />
        </span>
      </span>
      <p className="mt-6 text-[13px] font-semibold uppercase tracking-[0.12em] text-success">{isIn ? "Checked in" : "Checked out"}</p>
      <p className="mt-2 text-[40px] font-semibold leading-none tracking-tight text-ink">{fmtTime(res.server_time)}</p>
      <div className="mt-6 w-full max-w-[340px] divide-y divide-line rounded-[16px] border border-line bg-white text-left text-[14px] shadow-[var(--shadow-card)]">
        <Row icon={<MapPin size={16} />} label="Site" value={res.site.name} />
        <Row icon={<Navigation size={16} />} label="Distance from site" value={`${Math.round(res.distance_from_site_m)} m`} />
        {isIn ? (
          <Row
            icon={<Clock3 size={16} />}
            label="Status"
            value={<span className={late ? "text-[#a86a10]" : "text-success"}>{late ? `Late by ${res.late_minutes} min` : "On time"}</span>}
          />
        ) : (
          <Row icon={<Clock3 size={16} />} label="Worked today" value={fmtMinutes(res.punch_type === "CHECK_OUT" ? res.worked_minutes : 0)} />
        )}
      </div>
      <Button size="lg" className="mt-8 w-full max-w-[340px] rounded-full" onClick={onDone}>
        Done
      </Button>
    </Centered>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <span className="text-subtle">{icon}</span>
      <span className="flex-1 text-muted">{label}</span>
      <span className="font-semibold text-ink">{value}</span>
    </div>
  );
}

const BLOCK_META: Record<string, { title: string; icon: React.ReactNode; tip?: string; retake?: boolean }> = {
  OUTSIDE_GEOFENCE: { title: "You're outside your site", icon: <Navigation size={30} />, tip: "Walk inside the site boundary and try again." },
  LOW_ACCURACY: { title: "GPS signal too weak", icon: <SignalLow size={30} />, tip: "Move near a window or step outside for a few seconds, then try again." },
  STALE_LOCATION: { title: "Location out of date", icon: <Clock3 size={30} />, tip: "Try again. We'll take a fresh reading." },
  MOCK_LOCATION: { title: "Fake location detected", icon: <ShieldAlert size={30} />, tip: "Turn off any fake-GPS app. This attempt has been logged." },
  LOCATION_OFF: { title: "Location is OFF", icon: <LocateOff size={30} />, tip: "Turn on Location from your phone's quick settings." },
  PERMISSION_DENIED: { title: "Location permission blocked", icon: <LocateOff size={30} />, tip: "Allow location for this site in your browser settings." },
  DEVICE_NOT_APPROVED: { title: "Device not approved", icon: <Smartphone size={30} />, tip: "Ask your admin to approve this device." },
  DEVICE_COMPROMISED: { title: "Device not allowed", icon: <ShieldAlert size={30} />, tip: "Attendance can't be marked from this device. Contact HR." },
  OUTSIDE_SHIFT_WINDOW: { title: "Outside your shift window", icon: <Clock3 size={30} /> },
  ALREADY_CHECKED_IN: { title: "Already checked in", icon: <CircleCheck size={30} /> },
  NOT_CHECKED_IN: { title: "Not checked in", icon: <TriangleAlert size={30} /> },
  SELFIE_REQUIRED: { title: "Selfie required", icon: <UserRoundX size={30} />, retake: true },
  SELFIE_INVALID: { title: "Selfie couldn't be read", icon: <UserRoundX size={30} />, retake: true },
  UNAUTHORIZED: { title: "Session ended", icon: <ShieldAlert size={30} />, tip: "Please sign in again." },
};

/** Blocked 422 (BRD 5.4): plain-language reason and what to do next. */
function BlockedView({
  code,
  message,
  details,
  onRetry,
  onRetake,
}: {
  code: string;
  message: string;
  details: Record<string, unknown>;
  onRetry?: () => void;
  onRetake: () => void;
}) {
  const meta = BLOCK_META[code] ?? { title: "Couldn't mark attendance", icon: <TriangleAlert size={30} />, tip: "Check your internet connection and try again." };
  const final = code === "ALREADY_CHECKED_IN" || code === "NOT_CHECKED_IN" || code === "DEVICE_COMPROMISED" || code === "DEVICE_NOT_APPROVED";
  return (
    <Centered>
      <span className="flex h-24 w-24 items-center justify-center rounded-full bg-danger-soft text-danger">{meta.icon}</span>
      <p className="mt-6 text-[22px] font-semibold tracking-tight text-ink">{meta.title}</p>
      <p className="mt-2 max-w-[320px] text-[14px] text-muted">{message}</p>
      {typeof details.distance_m === "number" && (
        <p className="mt-4 rounded-full bg-warning-soft px-4 py-1.5 text-[13px] font-semibold text-[#8f5a0c]">
          {details.distance_m.toLocaleString("en-IN")} m from {String(details.nearest_site ?? "your site")}
        </p>
      )}
      {meta.tip && <p className="mt-4 max-w-[320px] text-[13px] text-subtle">{meta.tip}</p>}
      <p className="mt-2 text-[11.5px] uppercase tracking-wide text-subtle">Code: {code}</p>
      <div className="mt-8 flex w-full max-w-[340px] flex-col gap-2.5">
        {!final && (meta.retake || !onRetry) && (
          <Button size="lg" className="rounded-full" onClick={onRetake}>
            <Camera size={17} /> Retake selfie
          </Button>
        )}
        {!final && !meta.retake && onRetry && (
          <Button size="lg" className="rounded-full" onClick={onRetry}>
            <RefreshCcw size={17} /> Try again
          </Button>
        )}
        <Link href="/me" className="py-2 text-[14px] font-medium text-primary">
          Back to home
        </Link>
      </div>
    </Centered>
  );
}
