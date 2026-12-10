"use client";

import { useState } from "react";
import { RefreshCw, RotateCcw, ScanFace, TriangleAlert } from "lucide-react";

import { errorNotice, LoadState, type Notice } from "@/components/admin-portal/PageNotice";
import { Button, Card, CardHeader, KeyValue } from "@/components/shared/ui";
import { FaceStatusBadge } from "@/components/shared/ui/status";
import { enrolFace, FACE_POSES, getFaceProfile, reenrolFace, resetFace } from "@/lib/admin-portal/face";
import { getCurrentAdmin } from "@/lib/admin-portal/session";
import { fmtDateTime } from "@/lib/format";
import type { FacePose, FaceProfile } from "@/lib/types";
import { useAsync } from "@/lib/use-async";

import { FaceEnrolModal, type FaceEnrolMode } from "./FaceEnrolModal";
import { FacePhotoTile } from "./FacePhotoTile";
import { FaceResetModal } from "./FaceResetModal";

type Person = { id: string; fullName: string; employeeCode: string };

/** W18 — Face tab on the user detail page (Admin, Super Admin): status, enrol 3 photos, re-enrol, reset. */
export function FaceTab({ user, onNotice }: { user: Person; onNotice: (n: Notice) => void }) {
  const { data, error, loading, reload } = useAsync(() => getFaceProfile(user.id), [user.id]);
  const [fresh, setFresh] = useState<FaceProfile | null>(null);
  const [enrol, setEnrol] = useState<FaceEnrolMode | null>(null);
  const [reset, setReset] = useState(false);
  const [busy, setBusy] = useState(false);

  const face = fresh?.userId === user.id ? fresh : data;
  if (!face) return <LoadState loading={loading} error={error} onRetry={reload} label="the face profile" />;

  const enrolled = face.status !== "NOT_ENROLLED";
  const photoOf = (pose: FacePose) => face.photos.find((p) => p.pose === pose);

  const saveEnrol = async (photos: Record<FacePose, string>, reason: string) => {
    const admin = getCurrentAdmin();
    const by = { id: admin.id, name: admin.name };
    const reenrol = enrol === "reenrol";
    setFresh(reenrol ? await reenrolFace(user.id, photos, reason, by) : await enrolFace(user.id, photos, by));
    setEnrol(null);
    onNotice({ tone: "success", text: reenrol ? `${user.fullName}'s face photos were replaced.` : `${user.fullName} is now enrolled.` });
  };

  const doReset = async (reason: string) => {
    setBusy(true);
    try {
      setFresh(await resetFace(user.id, reason));
      onNotice({ tone: "success", text: `${user.fullName}'s face profile was reset.` });
    } catch (e) {
      onNotice(errorNotice(e, "Couldn't reset the face profile."));
    } finally {
      setBusy(false);
      setReset(false);
    }
  };

  return (
    <>
      <Card>
        <CardHeader
          title="Face profile"
          subtitle="The selfie taken at check-in is compared with these 3 photos"
          actions={
            enrolled ? (
              <>
                <Button variant="secondary" size="sm" onClick={() => setEnrol("reenrol")}>
                  <RefreshCw size={14} /> Re-enrol
                </Button>
                <Button variant="ghost" size="sm" className="text-danger hover:bg-danger-soft hover:text-danger" onClick={() => setReset(true)}>
                  <RotateCcw size={14} /> Reset
                </Button>
              </>
            ) : (
              <Button size="sm" onClick={() => setEnrol("enrol")}>
                <ScanFace size={14} /> Enrol face
              </Button>
            )
          }
        />

        <div className="px-5 py-5">
          {face.status === "NEEDS_REENROLMENT" && (
            <p className="mb-5 flex items-start gap-2 rounded-[var(--radius-control)] bg-warning-soft px-3 py-2.5 text-[13px] text-[#a86a10]">
              <TriangleAlert size={16} className="mt-0.5 shrink-0" />
              <span>
                <b>{face.attentionReason ?? "New photos are needed"}.</b> Re-enrol to take new photos.
              </span>
            </p>
          )}

          <div className="grid gap-6 md:grid-cols-[minmax(240px,320px)_1fr]">
            <div className="h-fit rounded-[var(--radius-control)] border border-line px-4 py-1">
              <KeyValue label="Status" value={<FaceStatusBadge status={face.status} />} />
              <KeyValue label={face.reenrolReason ? "Re-enrolled on" : "Enrolled on"} value={enrolled ? fmtDateTime(face.enrolledAt) : "–"} />
              <KeyValue label={face.reenrolReason ? "Re-enrolled by" : "Enrolled by"} value={face.enrolledBy ?? "–"} />
              {face.reenrolReason && <KeyValue label="Reason" value={<span className="font-normal">{face.reenrolReason}</span>} />}
            </div>

            <div>
              <div className="grid max-w-[600px] grid-cols-3 gap-4">
                {FACE_POSES.map((pose) => {
                  const photo = photoOf(pose);
                  return (
                    <FacePhotoTile
                      key={pose}
                      pose={pose}
                      name={user.fullName}
                      url={photo ? photo.url : undefined}
                      className={!photo ? "border-dashed" : undefined}
                    />
                  );
                })}
              </div>
              {!enrolled && (
                <p className="mt-4 text-[13px] text-muted">
                  Not enrolled yet. Enrol 3 photos so check-in selfies can be matched to {user.fullName}.
                </p>
              )}
            </div>
          </div>
        </div>
      </Card>

      <FaceEnrolModal target={enrol ? { mode: enrol, user } : null} onClose={() => setEnrol(null)} onConfirm={saveEnrol} />
      <FaceResetModal user={reset ? user : null} onClose={() => setReset(false)} onConfirm={doReset} busy={busy} />
    </>
  );
}
