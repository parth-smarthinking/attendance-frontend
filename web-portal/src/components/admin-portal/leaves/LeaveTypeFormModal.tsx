"use client";

import { useState } from "react";

import { Button, Field, Input, Modal, Select, Toggle } from "@/components/shared/ui";
import type { AttachmentRule, LeaveType } from "@/lib/types";

import { ATTACHMENT_RULE_LABEL } from "./leave-utils";

type Errors = Partial<Record<"code" | "name" | "quota" | "carry" | "after", string>>;

/** W20 — add / edit leave type form in a modal. Mount with a `key` so it resets per type. */
export function LeaveTypeFormModal({
  open,
  leaveType,
  existing,
  onClose,
  onSave,
  saving = false,
}: {
  open: boolean;
  leaveType: LeaveType | null;
  existing: LeaveType[];
  onClose: () => void;
  onSave: (t: Omit<LeaveType, "id">) => void;
  saving?: boolean;
}) {
  const [code, setCode] = useState(leaveType?.code ?? "");
  const [name, setName] = useState(leaveType?.name ?? "");
  const [paid, setPaid] = useState(leaveType?.isPaid ?? true);
  const [quota, setQuota] = useState(String(leaveType?.yearlyQuota ?? 12));
  const [carry, setCarry] = useState(String(leaveType?.carryForwardMax ?? 0));
  const [halfDay, setHalfDay] = useState(leaveType?.allowHalfDay ?? true);
  const [rule, setRule] = useState<AttachmentRule>(leaveType?.attachmentRule ?? "NONE");
  const [after, setAfter] = useState(String(leaveType?.attachmentAfterDays ?? 2));
  const [active, setActive] = useState(leaveType?.isActive ?? true);
  const [errors, setErrors] = useState<Errors>({});

  const num = (v: string) => (v.trim() === "" ? NaN : Number(v));
  const halfStep = (n: number) => Number.isFinite(n) && (n * 2) % 1 === 0;

  const submit = () => {
    const e: Errors = {};
    const c = code.trim().toUpperCase();
    if (!c) e.code = "Code is required";
    else if (!/^[A-Z0-9]{1,6}$/.test(c)) e.code = "1–6 letters or digits";
    else if (existing.some((t) => t.code.toUpperCase() === c && t.id !== leaveType?.id)) e.code = "This code is already used";
    if (!name.trim()) e.name = "Name is required";
    const q = num(quota);
    if (!halfStep(q) || q < 0 || q > 365) e.quota = "0–365 days, whole or half";
    const cf = num(carry);
    if (!halfStep(cf) || cf < 0) e.carry = "0 or more, whole or half";
    else if (halfStep(q) && cf > q) e.carry = "Can't be more than the yearly quota";
    const a = num(after);
    if (rule === "REQUIRED_ABOVE_DAYS" && (!Number.isInteger(a) || a < 1 || a > 60)) e.after = "1–60 days";
    setErrors(e);
    if (Object.keys(e).length) return;
    onSave({
      code: c,
      name: name.trim(),
      isPaid: paid,
      yearlyQuota: q,
      carryForwardMax: cf,
      allowHalfDay: halfDay,
      attachmentRule: rule,
      attachmentAfterDays: rule === "REQUIRED_ABOVE_DAYS" ? a : null,
      isActive: active,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      width={560}
      title={leaveType ? `Edit leave type · ${leaveType.name}` : "Add leave type"}
      subtitle="Rules used when employees apply for this leave"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={saving}>
            {saving ? "Saving…" : leaveType ? "Save changes" : "Add leave type"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-[140px_1fr] gap-3">
          <Field label="Code" required error={errors.code}>
            <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. L" maxLength={6} className="font-mono uppercase" autoFocus />
          </Field>
          <Field label="Name" required error={errors.name}>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Leaves" />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Yearly quota (days)" required error={errors.quota}>
            <Input type="number" min={0} max={365} step={0.5} value={quota} onChange={(e) => setQuota(e.target.value)} />
          </Field>
          <Field label="Carry forward max (days)" error={errors.carry} hint="Unused days moved to next year. 0 = none.">
            <Input type="number" min={0} step={0.5} value={carry} onChange={(e) => setCarry(e.target.value)} />
          </Field>
        </div>

        <div className="grid grid-cols-[1fr_140px] gap-3">
          <Field label="Attachment rule" hint="When a document (e.g. medical certificate) is needed">
            <Select value={rule} onChange={(e) => setRule(e.target.value as AttachmentRule)}>
              {(Object.keys(ATTACHMENT_RULE_LABEL) as AttachmentRule[]).map((r) => (
                <option key={r} value={r}>
                  {ATTACHMENT_RULE_LABEL[r]}
                </option>
              ))}
            </Select>
          </Field>
          {rule === "REQUIRED_ABOVE_DAYS" && (
            <Field label="Above (days)" required error={errors.after}>
              <Input type="number" min={1} max={60} value={after} onChange={(e) => setAfter(e.target.value)} />
            </Field>
          )}
        </div>

        <div className="divide-y divide-line rounded-[var(--radius-control)] border border-line">
          <Row label="Paid" hint="Salary is not cut for this leave">
            <Toggle checked={paid} onChange={setPaid} label={<span className="w-14 text-[13px]">{paid ? "Paid" : "Unpaid"}</span>} />
          </Row>
          <Row label="Half day" hint="Employees can apply for half a day">
            <Toggle checked={halfDay} onChange={setHalfDay} label={<span className="w-14 text-[13px]">{halfDay ? "Allowed" : "No"}</span>} />
          </Row>
          <Row label="Status" hint="Inactive types can't be applied for">
            <Toggle checked={active} onChange={setActive} label={<span className="w-14 text-[13px]">{active ? "Active" : "Inactive"}</span>} />
          </Row>
        </div>
      </div>
    </Modal>
  );
}

function Row({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-3 py-2.5">
      <span>
        <span className="block text-[13px] font-medium text-ink">{label}</span>
        <span className="block text-[12px] text-muted">{hint}</span>
      </span>
      {children}
    </div>
  );
}
