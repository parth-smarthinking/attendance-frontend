"use client";

import Link from "next/link";
import { useState } from "react";
import { BellOff, CheckCheck, ExternalLink, FileJson, MapPinOff } from "lucide-react";

import { Button, Field, KeyValue, Modal, PersonCell, Textarea } from "@/components/shared/ui";
import { AlertStatusBadge, AlertTypeBadge, SeverityBadge, SEVERITY_META } from "@/components/shared/ui/status";
import { distanceM, GeoMap, type MapFence, type MapPin } from "@/components/shared/map/GeoMap";
import { osmUrl } from "@/components/admin-portal/attendance/utils";
import { fmtDateTime } from "@/lib/format";
import { siteById, userById } from "@/lib/mock-data";
import { livePositions } from "@/lib/mock-livemap";
import { personName } from "@/lib/phase2-people";
import type { Alert, LatLng } from "@/lib/types";

export type AlertAction = "acknowledge" | "close";

/**
 * Acknowledge or close one or more alerts with a remark (BRD ALT-03, required).
 * Remount with a new `key` to reset the form.
 */
export function AlertActionModal({
  action,
  alerts,
  onClose,
  onConfirm,
}: {
  action: AlertAction | null;
  alerts: Alert[];
  onClose: () => void;
  onConfirm: (remark: string) => void;
}) {
  const [remark, setRemark] = useState("");
  const [touched, setTouched] = useState(false);
  const ack = action === "acknowledge";
  const missing = !remark.trim();
  const single = alerts.length === 1 ? alerts[0] : null;
  const user = single ? userById(single.userId) : null;

  const submit = () => {
    setTouched(true);
    if (missing) return;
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
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant={ack ? "primary" : "success"} onClick={submit}>
            {ack ? <CheckCheck size={16} /> : <BellOff size={16} />}
            {ack ? "Acknowledge" : "Close alert"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {single && user ? (
          <div className="rounded-[var(--radius-control)] border border-line bg-porcelain px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <PersonCell name={user.fullName} sub={user.employeeCode} size={32} />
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

/** Where the alert happened: the site fence plus the captured (or last known) position. */
export function AlertMapModal({ alert, onClose }: { alert: Alert | null; onClose: () => void }) {
  const site = alert ? siteById(alert.siteId) : null;
  const user = alert ? userById(alert.userId) : null;
  const lastKnown = alert && !alert.location ? (alert.data.last_known as LatLng | undefined) ?? null : null;
  const point = alert?.location ?? lastKnown;

  const fences: MapFence[] = site
    ? [{ id: site.id, name: site.name, type: site.geofenceType, center: site.center, radiusM: site.radiusM, polygon: site.polygon, active: site.status === "ACTIVE", highlight: true }]
    : [];
  const pins: MapPin[] = point && alert
    ? [{
        id: alert.id,
        position: point,
        label: alert.location ? `${user?.fullName ?? ""} · alert position` : `${user?.fullName ?? ""} · last known position`,
        color: alert.location ? SEVERITY_META[alert.severity].color : "#8a94a6",
        radius: 9,
        accuracyM: typeof alert.data.accuracy_m === "number" ? alert.data.accuracy_m : null,
      }]
    : [];
  const distance = point && site ? Math.round(distanceM(point, site.center)) : null;

  return (
    <Modal
      open={!!alert}
      onClose={onClose}
      width={760}
      title="Alert on map"
      subtitle={alert && user ? `${user.fullName} · ${alert.message}` : undefined}
      footer={
        <>
          {point && (
            <a href={osmUrl(point.lat, point.lng)} target="_blank" rel="noopener noreferrer" className="mr-auto inline-flex items-center gap-1 self-center text-[13px] font-medium text-primary hover:underline">
              Open in OpenStreetMap <ExternalLink size={13} />
            </a>
          )}
          {alert && livePositions.some((p) => p.userId === alert.userId) && (
            <Link href={`/live-map?user=${alert.userId}`} className="self-center text-[13px] font-medium text-primary hover:underline">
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
            <span>Site: <span className="font-medium text-ink">{site?.name ?? "–"}</span></span>
            {point && <span>Position: <span className="font-mono text-ink">{point.lat.toFixed(5)}, {point.lng.toFixed(5)}</span></span>}
            {distance != null && <span>From site centre: <span className="font-medium text-ink">{distance.toLocaleString("en-IN")} m</span></span>}
          </div>
          {!alert.location && (
            <p className="flex items-center gap-2 rounded-[var(--radius-control)] bg-warning-soft px-3 py-2 text-[13px] text-[#a86a10]">
              <MapPinOff size={15} />
              {lastKnown ? "No position was captured for this alert. The grey pin is the last known position." : "No position was captured for this alert. Showing the employee's site."}
            </p>
          )}
          <div className="h-[380px] overflow-hidden rounded-[var(--radius-control)] border border-line">
            <GeoMap fences={fences} pins={pins} center={point ?? site?.center} fitBounds />
          </div>
        </div>
      )}
    </Modal>
  );
}

/** Full alert record with its handling history and raw `data`. */
export function AlertDetailModal({ alert, onClose }: { alert: Alert | null; onClose: () => void }) {
  const user = alert ? userById(alert.userId) : null;
  const site = alert ? siteById(alert.siteId) : null;
  const acker = alert ? personName(alert.acknowledgedBy) : null;
  const closer = alert ? personName(alert.closedBy) : null;
  return (
    <Modal
      open={!!alert}
      onClose={onClose}
      width={620}
      title="Alert details"
      subtitle={alert ? `${fmtDateTime(alert.createdAt)} · ${alert.id}` : undefined}
      footer={
        <>
          {user && (
            <Link href={`/users/${user.id}`} className="mr-auto self-center text-[13px] font-medium text-primary hover:underline">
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
            <KeyValue label="Employee" value={user ? `${user.fullName} (${user.employeeCode})` : "–"} />
            <KeyValue label="Type" value={<AlertTypeBadge type={alert.type} />} />
            <KeyValue label="Severity" value={<SeverityBadge severity={alert.severity} />} />
            <KeyValue label="Status" value={<AlertStatusBadge status={alert.status} />} />
            <KeyValue label="Site" value={site?.name ?? "–"} />
            <KeyValue label="Message" value={alert.message} className="items-start" />
            <KeyValue label="Acknowledged" value={acker ? `${acker} · ${fmtDateTime(alert.acknowledgedAt)}` : "–"} />
            {alert.remark && <KeyValue label="Acknowledge remark" value={alert.remark} className="items-start" />}
            <KeyValue label="Closed" value={closer ? `${closer} · ${fmtDateTime(alert.closedAt)}` : "–"} />
            {alert.closeRemark && <KeyValue label="Close remark" value={alert.closeRemark} className="items-start" />}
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
