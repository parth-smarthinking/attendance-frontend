"use client";

import { useState, type ReactNode } from "react";
import { TriangleAlert } from "lucide-react";

import { Button, Field, KeyValue, Modal, Textarea } from "@/components/shared/ui";
import { DeviceBadge } from "@/components/shared/ui/status";
import type { Device } from "@/lib/types";

type Person = { fullName: string; employeeCode: string };

export type DeviceAction = "approve" | "reject" | "revoke";

const COPY: Record<DeviceAction, { title: string; button: string; variant: "success" | "danger"; placeholder: string }> = {
  approve: { title: "Approve device", button: "Approve", variant: "success", placeholder: "e.g. Verified new phone with the employee" },
  reject: { title: "Reject device", button: "Reject", variant: "danger", placeholder: "e.g. Personal phone not allowed, use company device" },
  revoke: { title: "Revoke device", button: "Revoke", variant: "danger", placeholder: "e.g. Phone lost / replaced" },
};

/** W10 — Approve / Reject / Revoke with a mandatory remark (BRD DEV: "with a mandatory remark"). */
export function DeviceActionModal({
  target,
  onClose,
  onConfirm,
  busy = false,
}: {
  target: { action: DeviceAction; device: Device; user: Person; currentApproved?: Device } | null;
  onClose: () => void;
  onConfirm: (remark: string) => void;
  busy?: boolean;
}) {
  return (
    <Modal open={!!target} onClose={onClose} title={target ? COPY[target.action].title : ""} subtitle={target ? `${target.user.fullName} · ${target.user.employeeCode}` : undefined}>
      {/* Keyed body so the remark resets for each device/action. */}
      {target && <Body key={`${target.device.id}-${target.action}`} target={target} onClose={onClose} onConfirm={onConfirm} busy={busy} />}
    </Modal>
  );
}

function Body({
  target,
  onClose,
  onConfirm,
  busy,
}: {
  target: { action: DeviceAction; device: Device; user: Person; currentApproved?: Device };
  onClose: () => void;
  onConfirm: (remark: string) => void;
  busy: boolean;
}) {
  const [remark, setRemark] = useState("");
  const [touched, setTouched] = useState(false);
  const { action, device, currentApproved } = target;
  const copy = COPY[action];
  const invalid = remark.trim().length < 3;

  return (
    <>
      <div className="mb-4 rounded-[var(--radius-control)] border border-line px-4 py-1">
        <KeyValue label="Device" value={device.model} />
        <KeyValue label="Platform" value={`${device.platform === "IOS" ? "iOS" : device.platform === "WEB" ? "Web browser" : "Android"} ${device.osVersion} · app ${device.appVersion}`} />
        <KeyValue label="Device ID" value={<span className="font-mono text-[12.5px]">{device.deviceUid}</span>} />
        <KeyValue label="Status" value={<DeviceBadge status={device.status} />} />
      </div>

      {action === "approve" && (device.isRooted || device.isEmulator) && (
        <Notice tone="danger">
          This device is flagged as {device.isRooted ? "rooted / jailbroken" : "an emulator"}, so it can&apos;t be approved (DEV-08).
        </Notice>
      )}
      {action === "approve" && currentApproved && (
        <Notice tone="warning">
          Only one approved device is allowed. <b>{currentApproved.model}</b> will be set to <b>Revoked</b>.
        </Notice>
      )}
      {action === "revoke" && <Notice tone="warning">The user will not be able to punch in until a new device is approved.</Notice>}

      <Field label="Remark" required error={touched && invalid ? "A remark is required (at least 3 characters)" : undefined} hint="Saved in the audit log">
        <Textarea value={remark} onChange={(e) => setRemark(e.target.value)} onBlur={() => setTouched(true)} placeholder={copy.placeholder} autoFocus />
      </Field>

      <div className="-mx-5 -mb-4 mt-5 flex justify-end gap-2 border-t border-line px-5 py-3">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button
          variant={copy.variant}
          disabled={busy}
          onClick={() => {
            setTouched(true);
            if (!invalid) onConfirm(remark.trim());
          }}
        >
          {copy.button}
        </Button>
      </div>
    </>
  );
}

function Notice({ tone, children }: { tone: "warning" | "danger"; children: ReactNode }) {
  return (
    <div
      className={`mb-4 flex items-start gap-2 rounded-[var(--radius-control)] px-3 py-2.5 text-[13px] ${
        tone === "danger" ? "bg-danger-soft text-[#b3343e]" : "bg-warning-soft text-[#a86a10]"
      }`}
    >
      <TriangleAlert size={16} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}
