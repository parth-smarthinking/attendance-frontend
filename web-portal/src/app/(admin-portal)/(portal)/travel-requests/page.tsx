"use client";

import { useMemo, useState } from "react";
import { Check, Eye, MapPin, Plane, X } from "lucide-react";

import { errorNotice, LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Badge, Button, Card, EmptyState, Field, FilterBar, IconButton, Modal, PersonCell, SearchInput, Table, Tabs, Td, Textarea, Th, Tr } from "@/components/shared/ui";
import { RequestStatusBadge } from "@/components/shared/ui/status";
import { decideTravelRequest, listTravelRequests, type TravelRow, type TravelStatus } from "@/lib/admin-portal/travel";
import { useCurrentAdmin } from "@/lib/admin-portal/session";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { useAsync } from "@/lib/use-async";

type Tab = TravelStatus | "ALL";
type Mode = "view" | "approve" | "reject";

const dates = (t: TravelRow) => (t.startDate === t.endDate ? fmtDate(t.startDate) : `${fmtDate(t.startDate)} – ${fmtDate(t.endDate)}`);
const mapLink = (lat: number, lng: number) => `https://www.google.com/maps?q=${lat},${lng}`;

/**
 * Travel requests: employees ask before travelling to one or more places. Their admin (or a Super Admin) approves
 * or rejects. On an approved trip's days the employee may check in and out at its places, and shows as "On travel"
 * on the live map.
 */
export default function TravelRequestsPage() {
  const isSuperAdmin = useCurrentAdmin().role === "SUPER_ADMIN";
  const { data, error, loading, reload } = useAsync(listTravelRequests, []);
  const list = useMemo(() => data ?? [], [data]);
  const [tab, setTab] = useState<Tab>("PENDING");
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState<{ mode: Mode; trip: TravelRow } | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  const searched = list.filter((t) => {
    const q = query.trim().toLowerCase();
    return !q || `${t.user.fullName} ${t.user.employeeCode} ${t.purpose} ${t.destinations.map((d) => d.name).join(" ")}`.toLowerCase().includes(q);
  });
  const count = (s: Tab) => searched.filter((t) => s === "ALL" || t.status === s).length;
  const rows = searched.filter((t) => tab === "ALL" || t.status === tab);

  return (
    <>
      <PageHeader
        title="Travel Requests"
        subtitle={isSuperAdmin ? "Trips employees asked to make; their admin or you decide" : "Trips the employees who work under you asked to make"}
        breadcrumbs={[{ label: "Workflows" }, { label: "Travel Requests" }]}
      />

      <PageNotice notice={notice} onDismiss={() => setNotice(null)} />

      {!data ? (
        <LoadState loading={loading} error={error} onRetry={reload} label="travel requests" />
      ) : (
        <Card>
          <Tabs
            className="px-4 pt-2"
            value={tab}
            onChange={setTab}
            tabs={[
              { value: "PENDING", label: "Pending", count: count("PENDING") },
              { value: "APPROVED", label: "Approved", count: count("APPROVED") },
              { value: "REJECTED", label: "Rejected", count: count("REJECTED") },
              { value: "CANCELLED", label: "Cancelled", count: count("CANCELLED") },
              { value: "ALL", label: "All", count: count("ALL") },
            ]}
          />
          <FilterBar>
            <SearchInput value={query} onChange={setQuery} placeholder="Search employee, purpose or place" className="w-72" />
          </FilterBar>
          <Table>
            <thead>
              <tr>
                <Th>Employee</Th>
                <Th>Dates</Th>
                <Th>Places</Th>
                <Th>Purpose</Th>
                <Th>Status</Th>
                <Th>Asked</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <Td colSpan={7}>
                    <EmptyState icon={<Plane size={28} />} title="No travel requests" text={tab === "PENDING" ? "Nothing is waiting for you." : "Try another tab or search."} />
                  </Td>
                </tr>
              ) : (
                rows.map((t) => (
                  <Tr key={t.id}>
                    <Td>
                      <PersonCell name={t.user.fullName} sub={t.user.employeeCode} href={`/users/${t.user.id}`} />
                    </Td>
                    <Td className="whitespace-nowrap">{dates(t)}</Td>
                    <Td className="max-w-[260px]">
                      <span className="line-clamp-2 text-[13px]">{t.destinations.map((d) => d.name).join(" → ")}</span>
                    </Td>
                    <Td className="max-w-[240px] text-muted">
                      <span className="line-clamp-2 text-[13px]">{t.purpose}</span>
                    </Td>
                    <Td>
                      <RequestStatusBadge status={t.status} />
                    </Td>
                    <Td className="whitespace-nowrap text-[13px] text-muted">{fmtDateTime(t.createdAt)}</Td>
                    <Td className="text-right">
                      <span className="inline-flex items-center gap-0.5">
                        <IconButton aria-label="View" title="View" onClick={() => setTarget({ mode: "view", trip: t })} className="h-8 w-8">
                          <Eye size={16} />
                        </IconButton>
                        {t.status === "PENDING" && (
                          <>
                            <IconButton aria-label="Approve" title="Approve" onClick={() => setTarget({ mode: "approve", trip: t })} className="h-8 w-8 hover:text-success">
                              <Check size={16} />
                            </IconButton>
                            <IconButton aria-label="Reject" title="Reject" onClick={() => setTarget({ mode: "reject", trip: t })} className="h-8 w-8 hover:text-danger">
                              <X size={16} />
                            </IconButton>
                          </>
                        )}
                      </span>
                    </Td>
                  </Tr>
                ))
              )}
            </tbody>
          </Table>
          <div className="px-4 py-3 text-[13px] text-muted">
            {rows.length} of {list.length} {list.length === 1 ? "request" : "requests"}
          </div>
        </Card>
      )}

      {target && (
        <TravelModal
          key={`${target.trip.id}-${target.mode}`}
          trip={target.trip}
          mode={target.mode}
          onMode={(mode) => setTarget({ ...target, mode })}
          onClose={() => setTarget(null)}
          onDone={(saved) => {
            setNotice({ tone: "success", text: `${saved.user.fullName}'s trip was ${saved.status === "APPROVED" ? "approved" : "rejected"}. They were notified.` });
            setTarget(null);
            reload();
          }}
          onError={(e) => setNotice(errorNotice(e, "Couldn't save the decision."))}
        />
      )}
    </>
  );
}

function TravelModal({
  trip,
  mode,
  onMode,
  onClose,
  onDone,
  onError,
}: {
  trip: TravelRow;
  mode: Mode;
  onMode: (m: Mode) => void;
  onClose: () => void;
  onDone: (t: TravelRow) => void;
  onError: (e: unknown) => void;
}) {
  const [remark, setRemark] = useState("");
  const [problem, setProblem] = useState("");
  const [saving, setSaving] = useState(false);

  const decide = async () => {
    if (mode === "reject" && !remark.trim()) {
      setProblem("Tell the employee why the trip is rejected");
      return;
    }
    setSaving(true);
    try {
      onDone(await decideTravelRequest(trip.id, mode === "approve" ? "approve" : "reject", remark));
    } catch (e) {
      onError(e);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={mode === "approve" ? "Approve travel?" : mode === "reject" ? "Reject travel?" : "Travel request"}
      subtitle={`${trip.user.fullName} · ${trip.user.employeeCode} · ${dates(trip)}`}
      width={560}
      footer={
        mode === "view" ? (
          trip.status === "PENDING" ? (
            <>
              <Button variant="danger" onClick={() => onMode("reject")}>Reject</Button>
              <Button variant="success" onClick={() => onMode("approve")}>Approve</Button>
            </>
          ) : (
            <Button variant="secondary" onClick={onClose}>Close</Button>
          )
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button variant={mode === "approve" ? "success" : "danger"} onClick={decide} disabled={saving}>
              {saving ? "Saving…" : mode === "approve" ? "Approve" : "Reject"}
            </Button>
          </>
        )
      }
    >
      <div className="grid gap-4">
        <div>
          <p className="mb-1 text-[12.5px] font-medium uppercase tracking-wide text-subtle">Purpose</p>
          <p className="text-[14px] text-ink">{trip.purpose}</p>
        </div>
        <div>
          <p className="mb-1.5 text-[12.5px] font-medium uppercase tracking-wide text-subtle">Places, in order</p>
          <ol className="grid gap-2">
            {trip.destinations.map((d) => (
              <li key={d.id} className="flex items-start gap-3 rounded-[var(--radius-control)] border border-line px-3 py-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[12px] font-semibold text-primary">{d.seq}</span>
                <span className="min-w-0 flex-1 text-[13.5px]">
                  <span className="font-medium text-ink">{d.name}</span>
                  {d.site ? (
                    <Badge tone="blue" className="ml-2">Site {d.site.code}</Badge>
                  ) : (
                    <span className="ml-2 text-[12.5px] text-muted">within {d.radiusM} m</span>
                  )}
                  {d.address && <span className="block text-[12.5px] text-muted">{d.address}</span>}
                </span>
                {d.lat !== null && d.lng !== null && (
                  <a href={mapLink(d.lat, d.lng)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[12.5px] text-primary hover:underline">
                    <MapPin size={13} /> Map
                  </a>
                )}
              </li>
            ))}
          </ol>
          <p className="mt-2 text-[12.5px] text-muted">Once approved, they can check in and out at these places on the trip&apos;s days.</p>
        </div>
        {trip.status !== "PENDING" && (
          <div className="rounded-[var(--radius-control)] bg-porcelain px-3 py-2.5 text-[13px]">
            <RequestStatusBadge status={trip.status} />
            {trip.approver && <span className="ml-2 text-muted">by {trip.approver} · {fmtDateTime(trip.decidedAt)}</span>}
            {trip.approverRemark && <p className="mt-1 text-ink">“{trip.approverRemark}”</p>}
          </div>
        )}
        {mode !== "view" && (
          <Field label={mode === "reject" ? "Reason" : "Remark"} required={mode === "reject"} error={problem || undefined} hint="The employee sees this">
            <Textarea value={remark} onChange={(e) => { setRemark(e.target.value); setProblem(""); }} maxLength={255} placeholder={mode === "reject" ? "e.g. Visit the client next week instead" : "Optional"} />
          </Field>
        )}
      </div>
    </Modal>
  );
}
