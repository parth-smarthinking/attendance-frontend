"use client";

import Link from "next/link";
import { useState } from "react";
import { BellOff, CheckCheck, FileJson, MapPinOff } from "lucide-react";

import { Button, Field, KeyValue, Modal, PersonCell, Textarea } from "@/components/shared/ui";
import { AlertStatusBadge, AlertTypeBadge, SeverityBadge } from "@/components/shared/ui/status";
import { GeoMap, type MapFence } from "@/components/shared/map/GeoMap";
import { useRefData } from "@/lib/admin-portal/ref-data";
import { fmtDateTime } from "@/lib/format";
import type { Alert } from "@/lib/types";

export type AlertAction = "acknowledge" | "close";

/**
 * Acknowledge or close one or more alerts with a remark (BRD ALT-03, required).
 * Remount with a new `key` to reset the form.
 */
export function AlertActionModal({
  action,
  alerts,
  busy = false,
  onClose,
  onConfirm,
}: {
  action: AlertAction | null;
  alerts: Alert[];
  busy?: boolean;
  onClose: () => void;
  onConfirm: (remark: string) => void;
}) {
  const [remark, setRemark] = useState("");
  const [touched, setTouched] = useState(false);
  const ack = action === "acknowledge";
  const missing = !remark.trim();
  const single = alerts.length === 1 ? alerts[0] : null;

  const submit = () => {
    setTouched(true);
    if (missing || busy) return;
    onConfirm(remark.trim());
  };

  return (
    <Modal
      open={!!action && alerts.length > 0}
      onClose={onClose}
      title={`${ack ? "Acknowledge" : "Close"} ${alerts.length > 1 ? `${alerts.length} alerts` : "alert"}`}
      subtitle={ack ? "Shows the team someone is looking into it. The alert stays visible until closed." : "Closing marks the alert as resolved."}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant={ack ? "primary" : "success"} onClick={submit} disabled={busy}>
            {ack ? <CheckCheck size={16} /> : <BellOff size={16} />}
            {busy ? "Saving…" : ack ? "Acknowledge" : "Close alert"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {single ? (
          <div className="rounded-[var(--radius-control)] border border-line bg-porcelain px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <PersonCell name={single.userName} sub={single.employeeCode} size={32} />
              <div className="flex gap-1.5">
                <SeverityBadge severity={single.severity} />
                <AlertTypeBadge type={single.type} />
              </div>
            </div>
            <p className="mt-2.5 text-[13.5px] text-ink">{single.message}</p>
            <p className="mt-0.5 text-[12px] text-muted">{fmtDateTime(single.createdAt)}</p>
          </div>
        ) : (
          <div className="rounded-[var(--radius-control)] border border-line bg-porcelain px-4 py-3 text-[13.5px]">
            <span className="font-medium">{alerts.length} alerts selected</span>
            <span className="text-muted"> · {alerts.filter((a) => a.severity === "HIGH").length} high severity</span>
          </div>
        )}
        <Field label="Remark" required error={touched && missing ? "A remark is required." : undefined} hint="Saved with the alert and shown in its history.">
          <Textarea
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            maxLength={255}
            placeholder={ack ? "e.g. Called the employee, checking with supervisor" : "e.g. Approved site visit"}
            autoFocus
          />
        </Field>
      </div>
    </Modal>
  );
}

/** Where the alert happened: alerts carry no position, so this shows the site fence it was raised for. */
export function AlertMapModal({ alert, onClose }: { alert: Alert | null; onClose: () => void }) {
  const { siteById } = useRefData();
  const site = alert ? siteById(alert.siteId) : undefined;

  const fences: MapFence[] = site
    ? [{ id: site.id, name: site.name, type: site.geofenceType, center: site.center, radiusM: site.radiusM, polygon: site.polygon, active: site.status === "ACTIVE", highlight: true }]
    : [];

  return (
    <Modal
      open={!!alert}
      onClose={onClose}
      width={760}
      title="Alert on map"
      subtitle={alert ? `${alert.userName} · ${alert.message}` : undefined}
      footer={
        <>
          {alert && (
            <Link href={`/live-map?user=${alert.userId}`} className="mr-auto self-center text-[13px] font-medium text-primary hover:underline">
              Open in live map
            </Link>
          )}
          <Button variant="secondary" onClick={onClose}>Close</Button>
        </>
      }
    >
      {alert && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-muted">
            <span>Site: <span className="font-medium text-ink">{alert.siteName ?? site?.name ?? "–"}</span></span>
          </div>
          <p className="flex items-center gap-2 rounded-[var(--radius-control)] bg-warning-soft px-3 py-2 text-[13px] text-[#a86a10]">
            <MapPinOff size={15} />
            {site
              ? "Alerts don't record a position. Showing the site it was raised for; open the live map for the employee's latest position."
              : "Alerts don't record a position, and this alert has no site. Open the live map for the employee's latest position."}
          </p>
          {site && (
            <div className="h-[380px] overflow-hidden rounded-[var(--radius-control)] border border-line">
              <GeoMap fences={fences} pins={[]} center={site.center} fitBounds />
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

/** Full alert record with its handling history and raw `data`. */
export function AlertDetailModal({ alert, onClose }: { alert: Alert | null; onClose: () => void }) {
  const acker = alert?.acknowledgedByName ?? null;
  return (
    <Modal
      open={!!alert}
      onClose={onClose}
      width={620}
      title="Alert details"
      subtitle={alert ? `${fmtDateTime(alert.createdAt)} · ${alert.id}` : undefined}
      footer={
        <>
          {alert && (
            <Link href={`/users/${alert.userId}`} className="mr-auto self-center text-[13px] font-medium text-primary hover:underline">
              View employee
            </Link>
          )}
          <Button variant="secondary" onClick={onClose}>Close</Button>
        </>
      }
    >
      {alert && (
        <div className="space-y-4">
          <div className="divide-y divide-line">
            <KeyValue label="Employee" value={`${alert.userName} (${alert.employeeCode})`} />
            <KeyValue label="Type" value={<AlertTypeBadge type={alert.type} />} />
            <KeyValue label="Severity" value={<SeverityBadge severity={alert.severity} />} />
            <KeyValue label="Status" value={<AlertStatusBadge status={alert.status} />} />
            <KeyValue label="Site" value={alert.siteName ?? "–"} />
            <KeyValue label="Message" value={alert.message} className="items-start" />
            <KeyValue label="Acknowledged" value={acker ? `${acker} · ${fmtDateTime(alert.acknowledgedAt)}` : "–"} />
            <KeyValue label="Closed" value={alert.closedAt ? fmtDateTime(alert.closedAt) : "–"} />
            <KeyValue label="Remark" value={alert.remark ?? "–"} className="items-start" />
          </div>
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-ink">
              <FileJson size={15} className="text-subtle" /> data
            </p>
            <pre className="max-h-60 overflow-auto rounded-[var(--radius-control)] bg-navy p-4 font-mono text-[12.5px] leading-5 text-white">
              {JSON.stringify(alert.data, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </Modal>
  );
}
