"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, X } from "lucide-react";

import { Button, Field, KeyValue, Modal, PersonCell, Textarea } from "@/components/shared/ui";
import { RequestStatusBadge } from "@/components/shared/ui/status";
import { fmtDate, fmtDateTime, fmtMinutes } from "@/lib/format";
import type { OvertimeRequest, Shift } from "@/lib/types";

export type DecisionMode = "approve" | "reject";

const shiftLabel = (name: string | null, shift?: Shift) => (shift ? `${shift.name} · ${shift.start}–${shift.end}` : (name ?? "–"));

/**
 * Approve or reject one or more pending overtime requests with a remark
 * (optional to approve, required to reject). Remount with a new `key` to reset.
 * `shift` is the full shift for a single request, found by name in the shifts list.
 */
export function OvertimeDecisionModal({
  mode,
  requests,
  shiftOf,
  busy = false,
  onClose,
  onConfirm,
}: {
  mode: DecisionMode | null;
  requests: OvertimeRequest[];
  shiftOf: (r: OvertimeRequest) => Shift | undefined;
  busy?: boolean;
  onClose: () => void;
  onConfirm: (remark: string) => void;
}) {
  const [remark, setRemark] = useState("");
  const [touched, setTouched] = useState(false);
  const approve = mode === "approve";
  const remarkMissing = !approve && !remark.trim();
  const totalOt = requests.reduce((s, r) => s + r.overtimeMinutes, 0);
  const single = requests.length === 1 ? requests[0] : null;
  const shift = single ? shiftOf(single) : undefined;

  const submit = () => {
    setTouched(true);
    if (remarkMissing || busy) return;
    onConfirm(remark.trim());
  };

  return (
    <Modal
      open={!!mode && requests.length > 0}
      onClose={onClose}
      title={`${approve ? "Approve" : "Reject"} overtime${requests.length > 1 ? ` (${requests.length} requests)` : ""}`}
      subtitle={approve ? "Approved minutes count towards the employee's overtime." : "Rejected minutes are not counted as overtime."}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant={approve ? "success" : "danger"} onClick={submit} disabled={busy}>
            {approve ? <Check size={16} /> : <X size={16} />}
            {busy ? "Saving…" : approve ? "Approve" : "Reject"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {single ? (
          <div className="rounded-[var(--radius-control)] border border-line bg-porcelain px-4 py-2">
            <div className="py-2">
              <PersonCell name={single.userName} sub={single.employeeCode} size={32} />
            </div>
            <div className="divide-y divide-line border-t border-line">
              <KeyValue label="Date" value={fmtDate(single.date)} />
              <KeyValue label="Shift" value={shiftLabel(single.shiftName, shift)} />
              <KeyValue label="Worked" value={fmtMinutes(single.workedMinutes)} />
              <KeyValue label="Overtime" value={`${single.overtimeMinutes} min (${fmtMinutes(single.overtimeMinutes)})`} />
            </div>
          </div>
        ) : (
          <div className="rounded-[var(--radius-control)] border border-line bg-porcelain px-4 py-3 text-[13.5px]">
            <span className="font-medium">{requests.length} pending requests</span>
            <span className="text-muted"> · {totalOt} min total ({fmtMinutes(totalOt)})</span>
          </div>
        )}
        <Field
          label="Remark"
          required={!approve}
          error={touched && remarkMissing ? "A remark is required to reject." : undefined}
          hint={approve ? "Optional. Shown to the employee and in the audit log." : "Tell the employee why the overtime was not accepted."}
        >
          <Textarea
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            maxLength={255}
            placeholder={approve ? "e.g. Month-end closing work" : "e.g. Not pre-approved by manager"}
            autoFocus
          />
        </Field>
      </div>
    </Modal>
  );
}

/** Read-only view of a decided (or any) overtime request. */
export function OvertimeDetailModal({
  request,
  shiftOf,
  onClose,
}: {
  request: OvertimeRequest | null;
  shiftOf: (r: OvertimeRequest) => Shift | undefined;
  onClose: () => void;
}) {
  const shift = request ? shiftOf(request) : undefined;
  return (
    <Modal
      open={!!request}
      onClose={onClose}
      title="Overtime request"
      subtitle={request ? `${request.userName} · ${fmtDate(request.date)}` : undefined}
      footer={
        <>
          {request && (
            <Link href={`/attendance/${encodeURIComponent(request.attendanceDayId)}`} className="mr-auto self-center text-[13px] font-medium text-primary hover:underline">
              View attendance day
            </Link>
          )}
          <Button variant="secondary" onClick={onClose}>Close</Button>
        </>
      }
    >
      {request && (
        <div className="divide-y divide-line">
          <KeyValue label="Status" value={<RequestStatusBadge status={request.status} />} />
          <KeyValue label="Shift" value={shiftLabel(request.shiftName, shift)} />
          <KeyValue label="Worked" value={fmtMinutes(request.workedMinutes)} />
          <KeyValue label="Full day" value={fmtMinutes(shift?.fullDayMin)} />
          <KeyValue label="Overtime" value={`${request.overtimeMinutes} min`} />
          {request.status === "APPROVED" && request.approvedOvertimeMinutes != null && (
            <KeyValue label="Counted" value={`${request.approvedOvertimeMinutes} min`} />
          )}
          <KeyValue label="Requested" value={fmtDateTime(request.requestedAt)} />
          <KeyValue label="Decided by" value={request.approverName ?? "–"} />
          <KeyValue label="Decided at" value={fmtDateTime(request.decidedAt)} />
          <KeyValue label="Remark" value={request.approverRemark ?? "–"} className="items-start" />
        </div>
      )}
    </Modal>
  );
}
