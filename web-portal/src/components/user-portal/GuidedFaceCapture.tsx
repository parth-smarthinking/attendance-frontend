"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Camera, CameraOff, CircleCheck, Loader2, RefreshCcw } from "lucide-react";

import { Button } from "@/components/shared/ui";
import { errorMessage, isApiError, type FaceStep } from "@/lib/api";
import { cn } from "@/lib/cn";

const ASK: Record<FaceStep, string> = {
  CENTER: "Look straight at the camera",
  LEFT: "Turn your head a little to your left",
  RIGHT: "Turn your head a little to your right",
};
const SHORT: Record<FaceStep, string> = { CENTER: "Straight", LEFT: "Left", RIGHT: "Right" };

type Photos = Partial<Record<FaceStep, Blob>>;

function cameraProblem(e: DOMException) {
  if (e.name === "NotSupportedError") return "This browser can't open the camera. Use Chrome or Safari over HTTPS.";
  if (e.name === "NotAllowedError") return "Camera access is blocked. Allow the camera for this site in your browser settings, then try again.";
  if (e.name === "NotFoundError" || e.name === "OverconstrainedError") return "No camera was found on this device.";
  return "The camera couldn't start. Close other apps using it and try again.";
}

/**
 * Takes one photo for each step the server asked for, then sends them. A refused photo is taken again.
 * Give it a new `key` for each challenge.
 */
export function GuidedFaceCapture({
  steps,
  onSubmit,
  onExpired,
}: {
  steps: FaceStep[];
  /** Sends the photos, in the order of `steps`. */
  onSubmit: (photos: Blob[]) => Promise<void>;
  /** The steps are too old: get new ones. */
  onExpired: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [photos, setPhotos] = useState<Photos>({});
  const [ready, setReady] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const current = steps.find((s) => !photos[s]) ?? null;

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    const start = navigator.mediaDevices?.getUserMedia
      ? navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false })
      : Promise.reject(new DOMException("No camera API", "NotSupportedError"));
    start
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          void videoRef.current.play().catch(() => {});
        }
      })
      .catch((e: DOMException) => !cancelled && setCamError(cameraProblem(e)));
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [attempt]);

  async function send(all: Photos) {
    setSending(true);
    setError(null);
    try {
      await onSubmit(steps.flatMap((s) => all[s] ?? []));
    } catch (e) {
      if (isApiError(e) && e.code === "FACE_CHALLENGE_EXPIRED") return onExpired();
      setError(errorMessage(e));
      if (isApiError(e) && e.code === "VALIDATION_ERROR") {
        // Only the refused photo is taken again; without a step the 3 photos do not belong together.
        const step = e.details.step as FaceStep | undefined;
        setPhotos(step ? { ...all, [step]: undefined } : {});
      }
      setSending(false);
    }
  }

  async function capture() {
    const v = videoRef.current;
    if (!v?.videoWidth || !current || sending) return;
    const scale = Math.min(1, 960 / v.videoWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(v.videoWidth * scale);
    canvas.height = Math.round(v.videoHeight * scale);
    // Not mirrored, unlike the preview: the server checks to which side the head is turned.
    canvas.getContext("2d")!.drawImage(v, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    if (!blob) return setError("The photo couldn't be taken. Try again.");
    const all = { ...photos, [current]: blob };
    setPhotos(all);
    setError(null);
    if (steps.every((s) => all[s])) await send(all);
  }

  return (
    <div>
      <ol className="mb-3 flex justify-center gap-2">
        {steps.map((s) => (
          <li
            key={s}
            aria-current={s === current ? "step" : undefined}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-3 py-1 text-[12.5px] font-medium",
              photos[s] ? "bg-success text-white" : s === current ? "bg-primary text-white" : "bg-porcelain text-muted",
            )}
          >
            {photos[s] && <CircleCheck size={13} />} {SHORT[s]}
          </li>
        ))}
      </ol>

      <div className="relative overflow-hidden rounded-[14px] bg-[#0d1626] text-white">
        {camError ? (
          <div className="flex h-[min(50vh,380px)] flex-col items-center justify-center px-8 text-center">
            <CameraOff size={38} className="text-white/60" />
            <p className="mt-3 text-[13.5px] text-white/80">{camError}</p>
            <Button
              type="button"
              variant="secondary"
              className="mt-4"
              onClick={() => {
                setCamError(null);
                setReady(false);
                setAttempt((a) => a + 1);
              }}
            >
              <RefreshCcw size={16} /> Try again
            </Button>
          </div>
        ) : (
          <>
            <video ref={videoRef} playsInline muted onLoadedData={() => setReady(true)} className="h-[min(50vh,380px)] w-full -scale-x-100 object-cover" />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="aspect-[3/4] h-[74%] rounded-[50%] border-[3px] border-dashed border-white/70" />
            </div>
            {/* The preview is a mirror: the person's own left is on the left. */}
            {!sending && current === "LEFT" && <ArrowLeft size={40} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2" />}
            {!sending && current === "RIGHT" && <ArrowRight size={40} aria-hidden className="absolute right-3 top-1/2 -translate-y-1/2" />}
            {(!ready || sending) && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55">
                <Loader2 size={32} className="animate-spin" />
                {sending && <p className="mt-3 text-[14px] font-medium">Checking your photos…</p>}
              </div>
            )}
          </>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger">
          {error}
        </p>
      )}

      {!camError && (
        <div className="mt-4 text-center">
          {current ? (
            <>
              <p aria-live="polite" className="text-[17px] font-semibold text-ink">
                {ASK[current]}
              </p>
              <p className="mt-0.5 text-[13px] text-muted">Keep your whole face inside the oval, in good light</p>
              <Button type="button" size="lg" className="mt-4 w-full rounded-full" onClick={() => void capture()} disabled={!ready || sending}>
                <Camera size={18} /> Take photo
              </Button>
            </>
          ) : (
            !sending && (
              <Button type="button" size="lg" className="w-full rounded-full" onClick={() => void send(photos)}>
                <RefreshCcw size={17} /> Try again
              </Button>
            )
          )}
        </div>
      )}
    </div>
  );
}
