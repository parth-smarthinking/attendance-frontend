"use client";

import { useState } from "react";
import { ArrowRight, Check, Info, X } from "lucide-react";

import { fmtClock } from "@/components/admin-portal/shifts/shift-utils";
import { Button, Field, KeyValue, Modal, Textarea } from "@/components/shared/ui";
import { LeaveStatusBadge, RegularizationTypeBadge } from "@/components/shared/ui/status";
import { loadRecordedTimes, type RegularizationDecision, type RegularizationRow } from "@/lib/admin-portal/regularizations";
import { cn } from "@/lib/cn";
import { fmtDateTime, fmtLongDate } from "@/lib/format";
import { useAsync } from "@/lib/use-async";

export type RegularizationModalMode = "view" | RegularizationDecision;

const COPY: Record<RegularizationDecision, { title: string; button: string; variant: "success" | "danger"; placeholder: string }> = {
  approve: { title: "Approve regularization", button: "Approve", variant: "success", placeholder: "Optional, e.g. Confirmed with the shift lead" },
  reject: { title: "Reject regularization", button: "Reject", variant: "danger", placeholder: "e.g. CCTV shows entry at 11:15, recorded time is correct" },
};

const clock = (t: string | null) => (t ? fmtClock(t) : null);

/** W21 — regularization details, and Approve / Reject (remark required to reject). */
export function RegularizationModal({
  target,
  onClose,
  onMode,
  onConfirm,
  busy = false,
}: {
  target: { mode: RegularizationModalMode; request: RegularizationRow } | null;
  onClose: () => void;
  /** Switch from the details view to approve / reject. */
  onMode: (mode: RegularizationDecision) => void;
  onConfirm: (remark: string) => void;
  busy?: boolean;
}) {
  const title = !target ? "" : target.mode === "view" ? "Regularization request" : COPY[target.mode].title;
  return (
    <Modal
      open={!!target}
      onClose={onClose}
      title={title}
      subtitle={target ? `${target.request.user.fullName} · ${target.request.user.employeeCode}` : undefined}
      width={580}
    >
      {/* Keyed body so the remark resets for each request / action. */}
      {target && <Body key={`${target.request.id}-${target.mode}`} target={target} onClose={onClose} onMode={onMode} onConfirm={onConfirm} busy={busy} />}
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
  target: { mode: RegularizationModalMode; request: RegularizationRow };
  onClose: () => void;
  onMode: (mode: RegularizationDecision) => void;
  onConfirm: (remark: string) => void;
  busy: boolean;
}) {
  const [remark, setRemark] = useState("");
  const [touched, setTouched] = useState(false);
  const { mode, request: r } = target;
  const pending = r.status === "PENDING";
  const invalid = mode === "reject" && remark.trim().length < 3;
  // What the attendance day has now (no day record yet = nothing recorded).
  const recorded = useAsync(() => (r.attendanceDayId ? loadRecordedTimes(r.attendanceDayId) : Promise.resolve({ in: null, out: null })), [r.attendanceDayId]);
  const rec = recorded.data;

  return (
    <>
      <div className="mb-4 rounded-[var(--radius-control)] border border-line px-4 py-1">
        <KeyValue label="Date" value={fmtLongDate(r.date)} />
        <KeyValue label="Type" value={<RegularizationTypeBadge type={r.type} />} />
        <KeyValue label="Site" value={r.site?.name ?? "–"} />
        <KeyValue label="Requested on" value={fmtDateTime(r.requestedAt)} />
        <KeyValue label="Status" value={<LeaveStatusBadge status={r.status} />} />
        {!pending && <KeyValue label={r.status === "CANCELLED" ? "Closed on" : "Decided"} value={`${r.approver ?? "–"} · ${fmtDateTime(r.decidedAt)}`} />}
      </div>

      {/* What attendance has now, and what the employee asks for. */}
      <div className="mb-4 overflow-hidden rounded-[var(--radius-control)] border border-line text-[13.5px]">
        <div className="grid grid-cols-[110px_1fr_24px_1fr] bg-[#f8fafd] px-4 py-2 text-[12px] font-semibold uppercase tracking-wide text-muted">
          <span />
          <span>{pending ? "Recorded" : "Attendance now"}</span>
          <span />
          <span>Requested</span>
        </div>
        {(
          [
            ["Check-in", rec?.in ?? null, r.requestedIn],
            ["Check-out", rec?.out ?? null, r.requestedOut],
          ] as const
        ).map(([label, now, req]) => (
          <div key={label} className="grid grid-cols-[110px_1fr_24px_1fr] items-center border-t border-line px-4 py-2.5">
            <span className="font-medium text-ink">{label}</span>
            {recorded.loading && !rec ? (
              <span className="text-subtle">…</span>
            ) : recorded.error ? (
              <span className="text-subtle">Couldn&apos;t load</span>
            ) : (
              <span className={cn(now ? "text-ink" : pending ? "text-danger" : "text-subtle", pending && req && now && "text-muted line-through")}>{clock(now) ?? "Missing"}</span>
            )}
            <span className="text-subtle">{req && <ArrowRight size={14} />}</span>
            <span className={req ? "font-semibold text-primary" : "text-subtle"}>{clock(req) ?? "No change"}</span>
          </div>
        ))}
      </div>

      <p className="mb-1.5 text-[13px] font-medium text-ink">Reason</p>
      <p className="mb-4 whitespace-pre-line rounded-[var(--radius-control)] bg-porcelain px-3 py-2.5 text-[13.5px] text-ink">{r.reason}</p>

      {!pending && r.remark && (
        <>
          <p className="mb-1.5 text-[13px] font-medium text-ink">Remark</p>
          <p className="mb-4 text-[13.5px] text-muted">{r.remark}</p>
        </>
      )}

      {mode === "approve" && (
        <p className="mb-4 flex items-start gap-2 rounded-[var(--radius-control)] bg-primary-soft px-3 py-2.5 text-[13px] text-primary">
          <Info size={16} className="mt-0.5 shrink-0" />
          Approving updates this day&apos;s attendance with the requested times.
        </p>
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
