"use client";

import { useState } from "react";
import { Check, FileImage, FileText, X } from "lucide-react";

import { Button, Field, KeyValue, Modal, Textarea } from "@/components/shared/ui";
import { LeaveStatusBadge, LeaveTypeBadge } from "@/components/shared/ui/status";
import type { LeaveDecision, LeaveRequestRow } from "@/lib/admin-portal/leave-requests";
import { fmtDate, fmtDateTime } from "@/lib/format";
import type { LeaveAttachment } from "@/lib/types";

import { fmtDays, fmtHalfDay } from "./leave-utils";

export type LeaveModalMode = "view" | LeaveDecision;

const COPY: Record<LeaveDecision, { title: string; button: string; variant: "success" | "danger"; placeholder: string }> = {
  approve: { title: "Approve leave", button: "Approve", variant: "success", placeholder: "Optional, e.g. Handover noted" },
  reject: { title: "Reject leave", button: "Reject", variant: "danger", placeholder: "e.g. Stock audit on these dates, please pick another week" },
};

/** W18 — leave request details, and Approve / Reject (remark required to reject). */
export function LeaveRequestModal({
  target,
  onClose,
  onMode,
  onConfirm,
  busy = false,
}: {
  target: { mode: LeaveModalMode; request: LeaveRequestRow } | null;
  onClose: () => void;
  /** Switch from the details view to approve / reject. */
  onMode: (mode: LeaveDecision) => void;
  onConfirm: (remark: string) => void;
  busy?: boolean;
}) {
  const title = !target ? "" : target.mode === "view" ? "Leave request" : COPY[target.mode].title;
  return (
    <Modal
      open={!!target}
      onClose={onClose}
      title={title}
      subtitle={target ? `${target.request.user.fullName} · ${target.request.user.employeeCode}` : undefined}
      width={560}
    >
      {/* Keyed body so the remark resets for each request / action. */}
      {target && (
        <Body key={`${target.request.id}-${target.mode}`} target={target} onClose={onClose} onMode={onMode} onConfirm={onConfirm} busy={busy} />
      )}
    </Modal>
  );
}

function Body({
  target,
  onClose,
  onMode,
  onConfirm,
  busy,
}: {
  target: { mode: LeaveModalMode; request: LeaveRequestRow };
  onClose: () => void;
  onMode: (mode: LeaveDecision) => void;
  onConfirm: (remark: string) => void;
  busy: boolean;
}) {
  const [remark, setRemark] = useState("");
  const [touched, setTouched] = useState(false);
  const { mode, request: r } = target;
  const pending = r.status === "PENDING";
  const invalid = mode === "reject" && remark.trim().length < 3;

  return (
    <>
      <div className="mb-4 rounded-[var(--radius-control)] border border-line px-4 py-1">
        <KeyValue label="Leave type" value={<LeaveTypeBadge code={r.leaveType.code} name={r.leaveType.name} />} />
        <KeyValue
          label="Dates"
          value={r.fromDate === r.toDate ? fmtDate(r.fromDate) : `${fmtDate(r.fromDate)} – ${fmtDate(r.toDate)}`}
        />
        <KeyValue label="Days" value={`${fmtDays(r.days)}${r.halfDay ? ` · ${fmtHalfDay(r.halfDay)}` : ""}${r.leaveType.isPaid ? "" : " · unpaid"}`} />
        <KeyValue label="Department" value={r.department?.name ?? "–"} />
        <KeyValue label="Applied on" value={fmtDateTime(r.appliedAt)} />
        <KeyValue label="Status" value={<LeaveStatusBadge status={r.status} />} />
        {!pending && <KeyValue label={r.status === "CANCELLED" ? "Closed on" : "Decided"} value={`${r.approver ?? "–"} · ${fmtDateTime(r.decidedAt)}`} />}
      </div>

      <p className="mb-1.5 text-[13px] font-medium text-ink">Reason</p>
      <p className="mb-4 whitespace-pre-line rounded-[var(--radius-control)] bg-porcelain px-3 py-2.5 text-[13.5px] text-ink">{r.reason}</p>

      {r.attachment && (
        <>
          <p className="mb-1.5 text-[13px] font-medium text-ink">Attachment</p>
          <AttachmentTile file={r.attachment} />
        </>
      )}

      {!pending && r.remark && (
        <>
          <p className="mb-1.5 text-[13px] font-medium text-ink">Remark</p>
          <p className="mb-4 text-[13.5px] text-muted">{r.remark}</p>
        </>
      )}

      {mode !== "view" && (
        <Field
          label="Remark"
          required={mode === "reject"}
          error={touched && invalid ? "A remark is required to reject (at least 3 characters)" : undefined}
          hint={mode === "reject" ? "Shown to the employee and saved in the audit log" : "Shown to the employee"}
        >
          <Textarea value={remark} onChange={(e) => setRemark(e.target.value)} onBlur={() => setTouched(true)} placeholder={COPY[mode].placeholder} autoFocus />
        </Field>
      )}

      <div className="-mx-5 -mb-4 mt-5 flex justify-end gap-2 border-t border-line px-5 py-3">
        <Button variant="secondary" onClick={onClose}>
          {mode === "view" ? "Close" : "Cancel"}
        </Button>
        {mode === "view" && pending && (
          <>
            <Button variant="secondary" className="text-danger hover:text-danger" onClick={() => onMode("reject")}>
              <X size={16} /> Reject
            </Button>
            <Button variant="success" onClick={() => onMode("approve")}>
              <Check size={16} /> Approve
            </Button>
          </>
        )}
        {mode !== "view" && (
          <Button
            variant={COPY[mode].variant}
            disabled={busy}
            onClick={() => {
              setTouched(true);
              if (!invalid) onConfirm(remark.trim());
            }}
          >
            {COPY[mode].button}
          </Button>
        )}
      </div>
    </>
  );
}

function AttachmentTile({ file }: { file: LeaveAttachment }) {
  const isImage = file.mimeType.startsWith("image/");
  const Icon = isImage ? FileImage : FileText;
  return (
    <div className="mb-4 flex items-center gap-3 rounded-[var(--radius-control)] border border-line px-3 py-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Icon size={17} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13.5px] font-medium text-ink">{file.fileName}</span>
        <span className="block text-[12px] text-muted">
          {isImage ? "Image" : "PDF"} · {fmtSize(file.sizeBytes)}
        </span>
      </span>
      {/* Opens through GET /files/signed-url once the backend stores leave attachments. */}
      <Button variant="secondary" size="sm" disabled title="Available once leave attachments are on the server">
        Open
      </Button>
    </div>
  );
}

const fmtSize = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`);
