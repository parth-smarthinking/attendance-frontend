"use client";

import Link from "next/link";
import { useState } from "react";
import { RefreshCw, RotateCcw, ScanFace, ShieldCheck } from "lucide-react";

import { errorNotice, LoadState, type Notice } from "@/components/admin-portal/PageNotice";
import { Button, Card, CardHeader, KeyValue } from "@/components/shared/ui";
import { FaceStatusBadge } from "@/components/shared/ui/status";
import { enrolFace, enrollerName, getFaceProfile, resetFace } from "@/lib/admin-portal/face";
import { getCurrentAdmin } from "@/lib/admin-portal/session";
import { fmtDateTime } from "@/lib/format";
import type { FacePose, FaceProfile } from "@/lib/types";
import { useAsync } from "@/lib/use-async";

import { FaceEnrolModal, type FaceEnrolMode } from "./FaceEnrolModal";
import { FaceResetModal } from "./FaceResetModal";

type Person = { id: string; fullName: string; employeeCode: string };

/** Face tab on the user detail page (Admin, Super Admin): status, enrol 3 photos, re-enrol, reset. */
export function FaceTab({ user, onNotice }: { user: Person; onNotice: (n: Notice) => void }) {
  const { data, error, loading, reload } = useAsync(() => getFaceProfile(user.id), [user.id]);
  const [fresh, setFresh] = useState<FaceProfile | null>(null);
  const [enrol, setEnrol] = useState<FaceEnrolMode | null>(null);
  const [reset, setReset] = useState(false);
  const [busy, setBusy] = useState(false);

  const face = fresh?.userId === user.id ? fresh : data;
  const enrolledById = face?.enrolledById ?? null;
  const me = getCurrentAdmin();
  const by = useAsync(
    () => (!enrolledById ? Promise.resolve(null) : enrolledById === me.id ? Promise.resolve("You") : enrollerName(enrolledById)),
    [enrolledById, me.id],
  );

  if (!face) return <LoadState loading={loading} error={error} onRetry={reload} label="the face profile" />;

  const enrolled = face.status === "ENROLLED";
  /** The employee sent photos: decided on the Face Approvals page. */
  const sent = face.status === "PENDING" || face.status === "REJECTED";

  /** Errors (no face, two faces, liveness…) are shown in the popup. */
  const saveEnrol = async (photos: Record<FacePose, string>) => {
    const reenrol = enrol === "reenrol";
    setFresh(await enrolFace(user.id, photos));
    setEnrol(null);
    onNotice({ tone: "success", text: reenrol ? `${user.fullName}'s face was enrolled again.` : `${user.fullName} is now enrolled.` });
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
          subtitle="The selfie taken at check-in is compared with this employee's enrolled face"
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

        <div className="grid gap-6 px-5 py-5 md:grid-cols-[minmax(240px,340px)_1fr]">
          <div className="h-fit rounded-[var(--radius-control)] border border-line px-4 py-1">
            <KeyValue label="Status" value={<FaceStatusBadge status={face.status} />} />
            {enrolled ? (
              <>
                <KeyValue label="Enrolled on" value={fmtDateTime(face.enrolledAt)} />
                <KeyValue label="Enrolled by" value={by.loading ? "…" : (by.data ?? "–")} />
              </>
            ) : (
              sent ? (
                <>
                  <KeyValue label="Sent on" value={fmtDateTime(face.enrolledAt)} />
                  {face.remark && <KeyValue label="Reason" value={face.remark} />}
                </>
              ) : face.wasReset && <KeyValue label="Reset on" value={fmtDateTime(face.updatedAt)} />
            )}
          </div>

          <div className="flex items-start gap-3 rounded-[var(--radius-control)] bg-porcelain px-4 py-3.5 text-[13px] leading-5 text-muted">
            <span className={enrolled ? "mt-0.5 text-success" : "mt-0.5 text-subtle"}>
              {enrolled ? <ShieldCheck size={18} /> : <ScanFace size={18} />}
            </span>
            <span>
              {enrolled ? (
                <>
                  <b className="text-ink">{user.fullName} is enrolled.</b> Check-in selfies are matched against the enrolled face. The 3 photos are
                  stored privately and deleted when the face is reset. Use <b className="text-ink">Re-enrol</b> after a big change
                  in appearance.
                </>
              ) : sent ? (
                <>
                  <b className="text-ink">
                    {face.status === "PENDING" ? `${user.fullName} sent face photos and can't check in yet.` : "The photos were rejected."}
                  </b>{" "}
                  {face.status === "PENDING" ? (
                    <>
                      Check them on the{" "}
                      <Link href="/face-approvals" className="font-medium text-primary hover:underline">Face Approvals</Link> page.
                    </>
                  ) : (
                    `${user.fullName} was asked to send new ones.`
                  )}{" "}
                  You can also enrol 3 photos yourself, which takes effect at once.
                </>
              ) : (
                <>
                  <b className="text-ink">{face.wasReset ? "The face profile was reset." : "Not enrolled yet."}</b> Enrol 3 photos (all looking straight
                  at the camera) so check-in selfies can be matched to {user.fullName}. The photos are checked, then stored privately.
                </>
              )}
            </span>
          </div>
        </div>
      </Card>

      <FaceEnrolModal target={enrol ? { mode: enrol, user } : null} onClose={() => setEnrol(null)} onConfirm={saveEnrol} />
      <FaceResetModal user={reset ? user : null} onClose={() => setReset(false)} onConfirm={doReset} busy={busy} />
    </>
  );
}
