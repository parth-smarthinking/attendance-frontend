"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { BellOff, BellRing, Check, CheckCheck, Download, Eye, Filter, MapPinned, OctagonAlert, RotateCcw, ShieldCheck, TriangleAlert, Info, X } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Button, Card, EmptyState, IconButton, KpiCard, Pagination, PersonCell, SearchInput, Select, Table, Tabs, Td, Th, Tr } from "@/components/shared/ui";
import { ALERT_TYPE_LABEL, AlertStatusBadge, AlertTypeBadge, SeverityBadge } from "@/components/shared/ui/status";
import { ActionsMenu, DateRangeInput, MultiSelect, PageSizeSelect, SortTh, useSort } from "@/components/admin-portal/attendance/controls";
import { addDays, compare, downloadCsv, inRange, istDate } from "@/components/admin-portal/attendance/utils";
import { AlertActionModal, AlertDetailModal, AlertMapModal, type AlertAction } from "@/components/admin-portal/alerts/AlertModals";
import { updateAlerts, useAlerts } from "@/lib/alerts-store";
import { cn } from "@/lib/cn";
import { fmtDate, fmtDateTime, fmtTime } from "@/lib/format";
import { siteById, sites, TODAY, userById, users } from "@/lib/mock-data";
import { getCurrentAdmin } from "@/lib/admin-portal/session";
import { personName } from "@/lib/phase2-people";
import type { Alert, AlertSeverity, AlertStatus, AlertType } from "@/lib/types";

type StatusTab = AlertStatus | "ALL";
type SortKey = "time" | "severity" | "name";

const ALL_TYPES = Object.keys(ALERT_TYPE_LABEL) as AlertType[];
const SEVERITY_RANK: Record<AlertSeverity, number> = { HIGH: 3, MEDIUM: 2, LOW: 1 };
const SORT_VALUE: Record<SortKey, (a: Alert) => string | number> = {
  time: (a) => a.createdAt,
  severity: (a) => SEVERITY_RANK[a.severity] * 1e13 + Date.parse(a.createdAt) / 1e3,
  name: (a) => userById(a.userId)?.fullName ?? "",
};

const DEFAULT_FROM = addDays(TODAY, -7);
const trackedUsers = users.filter((u) => u.isAttendanceTracked);

/** Phase 2 — Alerts (BRD 9.4, ALT-01..03): misuse and location alerts to acknowledge and close. */
export default function AlertsPage() {
  const alerts = useAlerts();
  const router = useRouter();
  const focusId = useSearchParams().get("alert");

  const [tab, setTab] = useState<StatusTab>("OPEN");
  const [from, setFrom] = useState(DEFAULT_FROM);
  const [to, setTo] = useState(TODAY);
  const [query, setQuery] = useState("");
  const [types, setTypes] = useState<AlertType[]>([]);
  const [severity, setSeverity] = useState<AlertSeverity | "">("");
  const [siteId, setSiteId] = useState("");
  const [userId, setUserId] = useState("");
  const [showFilters, setShowFilters] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [action, setAction] = useState<{ action: AlertAction; ids: string[]; key: number } | null>(null);
  const [detail, setDetail] = useState<Alert | null>(null);
  const [mapAlert, setMapAlert] = useState<Alert | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { sort, onSort } = useSort<SortKey>("time");

  // Opened from the top-bar bell: /alerts?alert=<id>
  const shownDetail = detail ?? (focusId ? alerts.find((a) => a.id === focusId) ?? null : null);
  const closeDetail = () => {
    setDetail(null);
    if (focusId) router.replace("/alerts", { scroll: false });
  };

  // Range + type + site + employee + search. KPI cards ignore severity and status so they stay clickable.
  const base = useMemo(() => {
    const q = query.trim().toLowerCase();
    return alerts.filter((a) => {
      const u = userById(a.userId);
      if (!u) return false;
      if (!inRange(istDate(a.createdAt), from, to)) return false;
      if (types.length && !types.includes(a.type)) return false;
      if (siteId && a.siteId !== siteId) return false;
      if (userId && a.userId !== userId) return false;
      if (q && !`${u.fullName} ${u.employeeCode} ${a.message}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [alerts, from, to, types, siteId, userId, query]);

  const open = base.filter((a) => a.status === "OPEN");
  const openBy = (s: AlertSeverity) => open.filter((a) => a.severity === s).length;
  const withSeverity = severity ? base.filter((a) => a.severity === severity) : base;
  const countBy = (s: AlertStatus) => withSeverity.filter((a) => a.status === s).length;

  const rows = useMemo(() => {
    const get = SORT_VALUE[sort.key];
    return withSeverity
      .filter((a) => tab === "ALL" || a.status === tab)
      .sort((a, b) => (sort.dir === "asc" ? 1 : -1) * compare(get(a), get(b)));
  }, [withSeverity, tab, sort]);

  const currentPage = Math.min(page, Math.max(1, Math.ceil(rows.length / pageSize)));
  const pageRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const actionableOnPage = pageRows.filter((a) => a.status !== "CLOSED");
  const allOnPage = actionableOnPage.length > 0 && actionableOnPage.every((a) => selected.has(a.id));
  const selectedAlerts = alerts.filter((a) => selected.has(a.id) && a.status !== "CLOSED");
  const selectedOpen = selectedAlerts.filter((a) => a.status === "OPEN");

  const togglePage = () => {
    const next = new Set(selected);
    actionableOnPage.forEach((a) => (allOnPage ? next.delete(a.id) : next.add(a.id)));
    setSelected(next);
  };
  const toggleRow = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const goTab = (t: StatusTab) => {
    setTab(t);
    setPage(1);
  };
  const pickSeverity = (s: AlertSeverity | "") => {
    setSeverity(s);
    setTab("OPEN");
    setPage(1);
  };
  const reset = () => {
    setFrom(DEFAULT_FROM);
    setTo(TODAY);
    setQuery("");
    setTypes([]);
    setSeverity("");
    setSiteId("");
    setUserId("");
    setPage(1);
  };
  const filtersActive = query || types.length || severity || siteId || userId || from !== DEFAULT_FROM || to !== TODAY;

  const openAction = (a: AlertAction, ids: string[]) => setAction({ action: a, ids, key: Date.now() });
  const actionAlerts = action
    ? alerts.filter((a) => action.ids.includes(a.id) && (action.action === "acknowledge" ? a.status === "OPEN" : a.status !== "CLOSED"))
    : [];

  const confirmAction = (remark: string) => {
    if (!action) return;
    const ids = new Set(actionAlerts.map((a) => a.id));
    const now = new Date().toISOString();
    const me = getCurrentAdmin().id;
    updateAlerts((list) =>
      list.map((a) => {
        if (!ids.has(a.id)) return a;
        return action.action === "acknowledge"
          ? { ...a, status: "ACKNOWLEDGED", acknowledgedBy: me, acknowledgedAt: now, remark }
          : { ...a, status: "CLOSED", closedBy: me, closedAt: now, closeRemark: remark };
      }),
    );
    setSelected((s) => new Set([...s].filter((id) => !ids.has(id))));
    setNotice(`${ids.size} alert${ids.size > 1 ? "s" : ""} ${action.action === "acknowledge" ? "acknowledged" : "closed"}.`);
    setAction(null);
  };

  const exportRows = (list: Alert[]) =>
    downloadCsv(
      `alerts_${from}_${to}.csv`,
      ["Time", "Severity", "Type", "Employee code", "Employee", "Site", "Message", "Status", "Acknowledged by", "Acknowledged at", "Remark", "Closed by", "Closed at", "Close remark"],
      list.map((a) => {
        const u = userById(a.userId)!;
        return [
          a.createdAt,
          a.severity,
          a.type,
          u.employeeCode,
          u.fullName,
          siteById(a.siteId)?.name,
          a.message,
          a.status,
          personName(a.acknowledgedBy),
          a.acknowledgedAt,
          a.remark,
          personName(a.closedBy),
          a.closedAt,
          a.closeRemark,
        ];
      }),
    );

  return (
    <>
      <PageHeader
        title="Alerts"
        subtitle="Mock location, compromised devices, employees leaving site and other events that need attention"
        breadcrumbs={[{ label: "Workflows" }, { label: "Alerts" }]}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Open alerts"
          value={open.length}
          sub="Waiting to be acknowledged"
          icon={<BellRing size={18} />}
          tone="navy"
          active={tab === "OPEN" && !severity}
          onClick={() => pickSeverity("")}
        />
        <KpiCard
          label="High severity"
          value={openBy("HIGH")}
          sub="Mock GPS, rooted phones, repeated blocks"
          icon={<OctagonAlert size={18} />}
          tone="red"
          active={severity === "HIGH"}
          onClick={() => pickSeverity("HIGH")}
        />
        <KpiCard
          label="Medium severity"
          value={openBy("MEDIUM")}
          sub="Left site, location off in shift"
          icon={<TriangleAlert size={18} />}
          tone="amber"
          active={severity === "MEDIUM"}
          onClick={() => pickSeverity("MEDIUM")}
        />
        <KpiCard
          label="Low severity"
          value={openBy("LOW")}
          sub="New devices"
          icon={<Info size={18} />}
          tone="blue"
          active={severity === "LOW"}
          onClick={() => pickSeverity("LOW")}
        />
      </div>

      {notice && (
        <div role="status" className="mt-6 flex items-center gap-2 rounded-[var(--radius-control)] border border-success/30 bg-success-soft px-4 py-2.5 text-[13.5px] text-[#0f7a58]">
          <Check size={16} />
          {notice}
          <button type="button" aria-label="Dismiss" onClick={() => setNotice(null)} className="ml-auto rounded p-0.5 hover:bg-white/60">
            <X size={15} />
          </button>
        </div>
      )}

      <Card className="mt-6">
        <Tabs
          className="px-4 pt-3"
          value={tab}
          onChange={goTab}
          tabs={[
            { value: "OPEN", label: "Open", count: countBy("OPEN") },
            { value: "ACKNOWLEDGED", label: "Acknowledged", count: countBy("ACKNOWLEDGED") },
            { value: "CLOSED", label: "Closed", count: countBy("CLOSED") },
            { value: "ALL", label: "All", count: withSeverity.length },
          ]}
        />

        <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-4">
          <ActionsMenu
            label={selectedAlerts.length ? `Actions · ${selectedAlerts.length}` : "Actions"}
            items={[
              { label: <><CheckCheck size={14} /> Acknowledge selected</>, onClick: () => openAction("acknowledge", selectedOpen.map((a) => a.id)), disabled: !selectedOpen.length },
              { label: <><BellOff size={14} /> Close selected</>, onClick: () => openAction("close", selectedAlerts.map((a) => a.id)), disabled: !selectedAlerts.length },
              { label: <><Download size={14} /> Export selected</>, onClick: () => exportRows(selectedAlerts), disabled: !selectedAlerts.length },
              { label: <><X size={14} /> Clear selection</>, onClick: () => setSelected(new Set()), disabled: !selected.size },
            ]}
          />
          <DateRangeInput from={from} to={to} max={TODAY} onChange={(f, t) => { setFrom(f); setTo(t); setPage(1); }} />
          <SearchInput value={query} onChange={(v) => { setQuery(v); setPage(1); }} placeholder="Search name, code or message" className="w-64" />
          <div className="ml-auto flex items-center gap-2">
            {selectedAlerts.length > 0 && (
              <>
                {selectedOpen.length > 0 && (
                  <Button variant="secondary" onClick={() => openAction("acknowledge", selectedOpen.map((a) => a.id))}>
                    <CheckCheck size={16} /> Acknowledge {selectedOpen.length}
                  </Button>
                )}
                <Button variant="success" onClick={() => openAction("close", selectedAlerts.map((a) => a.id))}>
                  <BellOff size={16} /> Close {selectedAlerts.length}
                </Button>
              </>
            )}
            <Button variant="secondary" onClick={() => exportRows(rows)} disabled={!rows.length}>
              <Download size={16} /> Export
            </Button>
            <Button variant={showFilters ? "primary" : "secondary"} onClick={() => setShowFilters(!showFilters)}>
              <Filter size={16} /> Filter
              {(types.length || severity || siteId || userId) && (
                <span className={cn("rounded-full px-1.5 text-[11px]", showFilters ? "bg-white/20" : "bg-primary-soft text-primary")}>
                  {types.length + [severity, siteId, userId].filter(Boolean).length}
                </span>
              )}
            </Button>
          </div>
        </div>

        {showFilters && (
          <div className="flex flex-wrap items-center gap-3 border-b border-line bg-[#fbfcfe] px-4 py-3">
            <MultiSelect
              label="Type"
              allLabel="All types"
              options={ALL_TYPES.map((t) => ({ value: t, label: ALERT_TYPE_LABEL[t] }))}
              value={types}
              onChange={(v) => { setTypes(v); setPage(1); }}
            />
            <Select value={severity} onChange={(e) => { setSeverity(e.target.value as AlertSeverity | ""); setPage(1); }} className="w-40" aria-label="Severity">
              <option value="">Any severity</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </Select>
            <Select value={siteId} onChange={(e) => { setSiteId(e.target.value); setPage(1); }} className="w-48" aria-label="Site">
              <option value="">All sites</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
            <Select value={userId} onChange={(e) => { setUserId(e.target.value); setPage(1); }} className="w-52" aria-label="Employee">
              <option value="">All employees</option>
              {trackedUsers.map((u) => (
                <option key={u.id} value={u.id}>{u.fullName} ({u.employeeCode})</option>
              ))}
            </Select>
            {filtersActive && (
              <Button variant="ghost" size="sm" onClick={reset}>
                <RotateCcw size={14} /> Reset
              </Button>
            )}
            <div className="ml-auto flex items-center gap-2 text-[13px] text-muted">
              {rows.length} alerts
              <PageSizeSelect value={pageSize} onChange={(n) => { setPageSize(n); setPage(1); }} options={[15, 30, 50]} />
            </div>
          </div>
        )}

        {!pageRows.length ? (
          <EmptyState
            icon={<ShieldCheck size={28} />}
            title={tab === "OPEN" ? "No open alerts" : "No alerts"}
            text="Nothing matches this range and these filters."
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th className="w-10 pr-0">
                  <input
                    type="checkbox"
                    aria-label="Select alerts on this page"
                    checked={allOnPage}
                    disabled={!actionableOnPage.length}
                    onChange={togglePage}
                    className="h-4 w-4 accent-[#2864c5] disabled:opacity-40"
                  />
                </Th>
                <SortTh label="Time" sortKey="time" sort={sort} onSort={onSort} />
                <SortTh label="Severity" sortKey="severity" sort={sort} onSort={onSort} />
                <Th>Type</Th>
                <Th>Emp code</Th>
                <SortTh label="Name" sortKey="name" sort={sort} onSort={onSort} />
                <Th>Site</Th>
                <Th>Message</Th>
                <Th>Status</Th>
                <Th>Acknowledged by</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((a) => {
                const u = userById(a.userId)!;
                const on = selected.has(a.id);
                const acker = personName(a.acknowledgedBy);
                const closed = a.status === "CLOSED";
                return (
                  <Tr key={a.id} className={cn(on && "bg-primary-soft/50 hover:bg-primary-soft/60", a.status === "OPEN" && a.severity === "HIGH" && !on && "bg-danger-soft/30")}>
                    <Td className="pr-0">
                      <input
                        type="checkbox"
                        aria-label={`Select alert ${a.id}`}
                        checked={on}
                        disabled={closed}
                        onChange={() => toggleRow(a.id)}
                        className="h-4 w-4 accent-[#2864c5] disabled:opacity-30"
                      />
                    </Td>
                    <Td>
                      <span className="font-medium">{fmtTime(a.createdAt)}</span>
                      <span className="block text-[12px] text-muted">{fmtDate(istDate(a.createdAt))}</span>
                    </Td>
                    <Td><SeverityBadge severity={a.severity} /></Td>
                    <Td><AlertTypeBadge type={a.type} /></Td>
                    <Td className="font-mono text-[12.5px] text-muted">{u.employeeCode}</Td>
                    <Td><PersonCell name={u.fullName} size={30} href={`/users/${u.id}`} /></Td>
                    <Td className="text-muted">{siteById(a.siteId)?.name ?? "–"}</Td>
                    <Td>
                      <span title={a.message} className="block max-w-[300px] truncate">{a.message}</span>
                    </Td>
                    <Td><AlertStatusBadge status={a.status} /></Td>
                    <Td>
                      {acker ? (
                        <>
                          <span className="font-medium">{acker}</span>
                          <span className="block text-[12px] text-muted">{fmtDateTime(a.acknowledgedAt)}</span>
                        </>
                      ) : (
                        <span className="text-subtle">–</span>
                      )}
                    </Td>
                    <Td className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {a.status === "OPEN" && (
                          <Button variant="secondary" size="sm" onClick={() => openAction("acknowledge", [a.id])}>
                            <CheckCheck size={14} /> Acknowledge
                          </Button>
                        )}
                        {!closed && (
                          <Button variant="secondary" size="sm" onClick={() => openAction("close", [a.id])}>
                            <BellOff size={14} /> Close
                          </Button>
                        )}
                        <IconButton title="View on map" aria-label="View on map" onClick={() => setMapAlert(a)} className="h-8 w-8">
                          <MapPinned size={16} />
                        </IconButton>
                        <IconButton title="View details" aria-label="View details" onClick={() => setDetail(a)} className="h-8 w-8">
                          <Eye size={16} />
                        </IconButton>
                      </div>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )}
        <Pagination page={currentPage} pageSize={pageSize} total={rows.length} onPage={setPage} />
      </Card>

      <AlertActionModal
        key={action?.key ?? 0}
        action={action?.action ?? null}
        alerts={actionAlerts}
        onClose={() => setAction(null)}
        onConfirm={confirmAction}
      />
      <AlertMapModal alert={mapAlert} onClose={() => setMapAlert(null)} />
      <AlertDetailModal alert={shownDetail} onClose={closeDetail} />
    </>
  );
}
