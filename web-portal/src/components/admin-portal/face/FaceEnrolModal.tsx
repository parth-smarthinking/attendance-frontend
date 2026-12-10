"use client";

import { useState } from "react";
import { Camera, CircleCheck, CircleX, Info, LoaderCircle, TriangleAlert } from "lucide-react";

import { Button, Field, Modal, Textarea } from "@/components/shared/ui";
import { FACE_POSES } from "@/lib/admin-portal/face";
import { cn } from "@/lib/cn";
import type { FacePose } from "@/lib/types";

import { FacePhotoTile } from "./FacePhotoTile";
import { checkFacePhoto, FACE_PHOTO_MAX_MB, FACE_PHOTO_TYPES } from "./face-utils";

export type FaceEnrolMode = "enrol" | "reenrol";

type Slot = { state: "checking" } | { state: "ok"; url: string } | { state: "bad"; url: string | null; problem: string };

/** W18 — Enrol (first time) or Re-enrol (replace all 3 photos, reason required). */
export function FaceEnrolModal({
  target,
  onClose,
  onConfirm,
}: {
  target: { mode: FaceEnrolMode; user: { fullName: string; employeeCode: string } } | null;
  onClose: () => void;
  /** Saves the photos; a thrown error is shown in the popup. */
  onConfirm: (photos: Record<FacePose, string>, reason: string) => Promise<void>;
}) {
  return (
    <Modal
      open={!!target}
      onClose={onClose}
      title={target?.mode === "reenrol" ? "Re-enrol face" : "Enrol face"}
      subtitle={target ? `${target.user.fullName} · ${target.user.employeeCode}` : undefined}
      width={680}
    >
      {target && <Body key={target.mode} mode={target.mode} name={target.user.fullName} onClose={onClose} onConfirm={onConfirm} />}
    </Modal>
  );
}

function Body({
  mode,
  name,
  onClose,
  onConfirm,
}: {
  mode: FaceEnrolMode;
  name: string;
  onClose: () => void;
  onConfirm: (photos: Record<FacePose, string>, reason: string) => Promise<void>;
}) {
  const [slots, setSlots] = useState<Partial<Record<FacePose, Slot>>>({});
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reenrol = mode === "reenrol";
  const reasonInvalid = reenrol && reason.trim().length < 3;
  const ready = FACE_POSES.filter((p) => slots[p]?.state === "ok").length;
  const allReady = ready === FACE_POSES.length;

  const pick = async (pose: FacePose, file: File | undefined) => {
    if (!file) return;
    setError(null);
    setSlots((s) => ({ ...s, [pose]: { state: "checking" } }));
    const res = await checkFacePhoto(file);
    setSlots((s) => ({ ...s, [pose]: res.ok ? { state: "ok", url: res.url } : { state: "bad", url: res.url, problem: res.problem } }));
  };

  const save = async () => {
    setTouched(true);
    if (!allReady || reasonInvalid) return;
    const photos = Object.fromEntries(FACE_POSES.map((p) => [p, (slots[p] as { url: string }).url])) as Record<FacePose, string>;
    setSaving(true);
    setError(null);
    try {
      await onConfirm(photos, reason.trim());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save the photos.");
      setSaving(false);
    }
  };

  return (
    <>
      <p className="mb-4 flex items-start gap-2 rounded-[var(--radius-control)] bg-primary-soft px-3 py-2.5 text-[13px] text-primary">
        <Info size={16} className="mt-0.5 shrink-0" />
        <span>
          Add 3 clear photos of the employee: front, slight left and slight right. Only one face in the photo, good light, no cap or sunglasses. JPG or PNG,
          up to {FACE_PHOTO_MAX_MB} MB each.
        </span>
      </p>

      {reenrol && (
        <p className="mb-4 flex items-start gap-2 rounded-[var(--radius-control)] bg-warning-soft px-3 py-2.5 text-[13px] text-[#a86a10]">
          <TriangleAlert size={16} className="mt-0.5 shrink-0" />
          The current 3 photos will be replaced by the new ones.
        </p>
      )}

      <div className="grid grid-cols-3 gap-4">
        {FACE_POSES.map((pose) => {
          const slot = slots[pose];
          return (
            <FacePhotoTile
              key={pose}
              pose={pose}
              name={name}
              className={cn(
                !slot && "border-dashed",
                slot?.state === "ok" && "border-success",
                slot?.state === "bad" && "border-danger",
                touched && !slot && "border-danger",
              )}
              footer={
                slot?.state === "ok" ? (
                  <span className="flex items-center gap-1 text-[#0f7a58]"><CircleCheck size={13} /> Looks good</span>
                ) : slot?.state === "bad" ? (
                  <span className="flex items-start gap-1 text-danger"><CircleX size={13} className="mt-0.5 shrink-0" /> {slot.problem}</span>
                ) : undefined
              }
            >
              <label className="group flex h-full w-full cursor-pointer items-center justify-center">
                <input
                  type="file"
                  accept={FACE_PHOTO_TYPES.join(",")}
                  capture="user"
                  className="sr-only"
                  disabled={saving || slot?.state === "checking"}
                  onChange={(e) => {
                    void pick(pose, e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                {!slot ? (
                  <span className="flex flex-col items-center gap-1.5 text-[13px] font-medium text-primary group-hover:underline">
                    <Camera size={22} />
                    Add photo
                  </span>
                ) : slot.state === "checking" ? (
                  <span className="flex flex-col items-center gap-1.5 text-[13px] text-muted">
                    <LoaderCircle size={22} className="animate-spin" />
                    Checking…
                  </span>
                ) : (
                  <>
                    {slot.url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- local preview
                      <img src={slot.url} alt="" className={cn("h-full w-full object-cover", slot.state === "bad" && "opacity-60")} />
                    ) : (
                      <CircleX size={26} className="text-danger" />
                    )}
                    <span className="absolute inset-x-0 bottom-0 bg-ink/55 py-1.5 text-center text-[12px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
                      {slot.state === "bad" ? "Choose another" : "Replace"}
                    </span>
                  </>
                )}
              </label>
            </FacePhotoTile>
          );
        })}
      </div>

      {reenrol && (
        <Field
          className="mt-5"
          label="Reason"
          required
          error={touched && reasonInvalid ? "A reason is required (at least 3 characters)" : undefined}
          hint="Saved in the audit log"
        >
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} onBlur={() => setTouched(true)} placeholder="e.g. New hairstyle and beard, face not matching at check-in" />
        </Field>
      )}

      {touched && !allReady && <p className="mt-4 text-[12.5px] text-danger">Add all 3 photos and make sure each one passes the check.</p>}
      {error && (
        <p className="mt-4 flex items-start gap-2 rounded-[var(--radius-control)] bg-danger-soft px-3 py-2.5 text-[13px] text-[#b3343e]">
          <CircleX size={16} className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}

      <div className="-mx-5 -mb-4 mt-5 flex items-center justify-between gap-2 border-t border-line px-5 py-3">
        <span className="text-[12.5px] text-muted">{ready} of 3 photos ready</span>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={save} disabled={saving}>
            {saving ? "Saving…" : reenrol ? "Re-enrol" : "Enrol face"}
          </Button>
        </div>
      </div>
    </>
  );
}
