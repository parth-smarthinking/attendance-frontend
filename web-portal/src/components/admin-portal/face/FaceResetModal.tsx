"use client";

import { useState } from "react";
import { TriangleAlert } from "lucide-react";

import { Button, Field, Modal, Textarea } from "@/components/shared/ui";

/** W18 — Reset: delete the face profile, with a mandatory reason (saved in the audit log). */
export function FaceResetModal({
  user,
  onClose,
  onConfirm,
  busy = false,
}: {
  user: { fullName: string; employeeCode: string } | null;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  busy?: boolean;
}) {
  return (
    <Modal open={!!user} onClose={onClose} title="Reset face profile?" subtitle={user ? `${user.fullName} · ${user.employeeCode}` : undefined}>
      {user && <Body onClose={onClose} onConfirm={onConfirm} busy={busy} />}
    </Modal>
  );
}

function Body({ onClose, onConfirm, busy }: { onClose: () => void; onConfirm: (reason: string) => void; busy: boolean }) {
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const invalid = reason.trim().length < 3;

  return (
    <>
      <p className="mb-4 flex items-start gap-2 rounded-[var(--radius-control)] bg-danger-soft px-3 py-2.5 text-[13px] text-[#b3343e]">
        <TriangleAlert size={16} className="mt-0.5 shrink-0" />
        <span>
          The 3 saved photos are deleted and the employee goes back to <b>Not enrolled</b>. Check-in selfies can&apos;t be matched until the face is enrolled
          again.
        </span>
      </p>

      <Field label="Reason" required error={touched && invalid ? "A reason is required (at least 3 characters)" : undefined} hint="Saved in the audit log">
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} onBlur={() => setTouched(true)} placeholder="e.g. Wrong person's photos were enrolled" autoFocus />
      </Field>

      <div className="-mx-5 -mb-4 mt-5 flex justify-end gap-2 border-t border-line px-5 py-3">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button
          variant="danger"
          disabled={busy}
          onClick={() => {
            setTouched(true);
            if (!invalid) onConfirm(reason.trim());
          }}
        >
          Reset
        </Button>
      </div>
    </>
  );
}
