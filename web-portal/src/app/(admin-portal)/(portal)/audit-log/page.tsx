"use client";

import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Home, ScrollText } from "lucide-react";

import { ActivityBreakdown } from "@/components/admin-portal/audit/ActivityBreakdown";
import { AuditDiff } from "@/components/admin-portal/audit/AuditDiff";
import { actionTone, changedKeys, entityHref, inRange, RANGE_OPTIONS, type AuditRange } from "@/components/admin-portal/audit/audit-meta";
import { Badge, Card, EmptyState, Pagination, PersonCell, Segmented, Select, Table, Td, Th } from "@/components/shared/ui";
import { cn } from "@/lib/cn";
import { fmtDate, fmtDateOfIso, fmtRole, humanize } from "@/lib/format";
import { LoadState } from "@/components/admin-portal/PageNotice";
import { downloadFile, listAuditLogs } from "@/lib/admin-portal/api";
import { errorMessage } from "@/lib/api";
import { todayIso, useToday } from "@/lib/today";
import { useAsync } from "@/lib/use-async";
import type { AuditLog } from "@/lib/types";

/** First business date the API should return for a range ("all" = no limit). */
const RANGE_DAYS: Record<AuditRange, number | null> = { "24h": 1, "7d": 7, "30d": 30, all: null };
const fromFor = (range: AuditRange) => {
  const days = RANGE_DAYS[range];
  return days === null ? undefined : todayIso(new Date(Date.now() - days * 864e5));
};

const PAGE_SIZE = 20;
const COLS = 8;
const NO_ACTOR = "__none";

const timeFmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
const istDate = (iso: string) => new Date(Date.parse(iso) + 330 * 60000).toISOString().slice(0, 10);
const prevDay = (ymd: string) => new Date(Date.parse(`${ymd}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);

function dayLabel(ymd: string, today: string) {
  if (ymd === today) return "Today";
  if (ymd === prevDay(today)) return "Yesterday";
  return fmtDate(ymd);
}

/** W17 — Audit log: append-only change history with activity breakdown and before/after diffs. */
export default function AuditLogPage() {
  const [range, setRange] = useState<AuditRange>("7d");
  const [entityType, setEntityType] = useState("");
  const [action, setAction] = useState("");
  const [actorId, setActorId] = useState("");
  const [sortDesc, setSortDesc] = useState(true);
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set());
  const [page, setPage] = useState(1);

  const TODAY = useToday();
  const [exportError, setExportError] = useState("");
  // Each range is one fetch; the 24h window is then trimmed to the exact last 24 hours.
  const { data, error, loading, reload } = useAsync(async () => ({ logs: await listAuditLogs(fromFor(range)), at: Date.now() }), [range]);
  const auditLogs = useMemo(() => data?.logs ?? [], [data]);
  const inWindow = useMemo(() => auditLogs.filter((l) => inRange(l.createdAt, range, data?.at ?? 0)), [auditLogs, range, data]);

  const entityTypes = useMemo(() => [...new Set(auditLogs.map((l) => l.entityType))].sort(), [auditLogs]);
  const actions = useMemo(() => [...new Set(auditLogs.map((l) => l.action))].sort(), [auditLogs]);
  const actors = useMemo(() => {
    const names = new Map<string, string>();
    auditLogs.forEach((l) => names.set(l.actorId ?? NO_ACTOR, l.actorId ? (l.actorName ?? l.actorId) : "System / not signed in"));
    return [...names].map(([id, name]) => ({ id, name }));
  }, [auditLogs]);

  const breakdown = useMemo(() => {
    const m = new Map<string, number>();
    inWindow.forEach((l) => m.set(l.action, (m.get(l.action) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [inWindow]);

  const rows = useMemo(
    () =>
      inWindow
        .filter((l) => (!entityType || l.entityType === entityType) && (!action || l.action === action) && (!actorId || (l.actorId ?? NO_ACTOR) === actorId))
        .sort((a, b) => (sortDesc ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt))),
    [inWindow, entityType, action, actorId, sortDesc],
  );
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const groups: { day: string; logs: AuditLog[] }[] = [];
  for (const l of pageRows) {
    const day = istDate(l.createdAt);
    const last = groups[groups.length - 1];
    if (last?.day === day) last.logs.push(l);
    else groups.push({ day, logs: [l] });
  }

  const stats = {
    total: inWindow.length,
    entityTypes: new Set(inWindow.map((l) => l.entityType)).size,
    actors: new Set(inWindow.filter((l) => l.actorId).map((l) => l.actorId)).size,
  };

  const resetPage = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };

  const toggle = (id: number) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  /** GET /audit-logs/export: the server builds the Excel file for the same range and filters. */
  const exportCsv = async () => {
    setExportError("");
    try {
      await downloadFile("/audit-logs/export", `audit-log_${range}.xlsx`, {
        from: fromFor(range),
        entity_type: entityType || undefined,
        action: action || undefined,
        actor_id: actorId && actorId !== NO_ACTOR ? actorId : undefined,
      });
    } catch (e) {
      setExportError(errorMessage(e, "Couldn't export the audit log."));
    }
  };

  return (
    <>
      <nav className="mb-3 flex items-center gap-1.5 text-[13px] text-muted">
        <Link href="/dashboard" className="hover:text-primary" aria-label="Home">
          <Home size={14} />
        </Link>
        <ChevronRight size={13} className="text-subtle" />
        <span className="font-medium text-primary">Audit log</span>
      </nav>

      {/* Hero band */}
      <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-navy px-7 py-6 text-white shadow-[var(--shadow-card)]">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-primary/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-primary/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div>
            <h1 className="flex items-center gap-2.5 text-[26px] font-semibold leading-8 tracking-tight">
              <ScrollText size={24} className="text-white/80" /> Audit log
            </h1>
            <p className="mt-1 text-[14px] text-white/75">
              Every admin change with before/after values · Append-only — entries cannot be edited or deleted
            </p>
          </div>
          <div className="flex items-center gap-8 border-white/20 md:border-l md:pl-8">
            <HeroStat value={stats.total} label="Total events" />
            <HeroStat value={stats.entityTypes} label="Entity types" />
            <HeroStat value={stats.actors} label="Active users" />
          </div>
        </div>
      </div>

      <div className="mt-4">
        <ActivityBreakdown counts={breakdown} active={action} onPick={resetPage(setAction)} onExport={exportCsv} />
      </div>

      {/* Range + filters */}
      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <Segmented options={RANGE_OPTIONS} value={range} onChange={resetPage(setRange)} />
        <div className="flex flex-wrap items-end gap-3">
          <FilterLabel label="Entity type">
            <Select value={entityType} onChange={(e) => resetPage(setEntityType)(e.target.value)} className="w-44">
              <option value="">All entities</option>
              {entityTypes.map((t) => (
                <option key={t} value={t}>{humanize(t)}</option>
              ))}
            </Select>
          </FilterLabel>
          <FilterLabel label="Action">
            <Select value={action} onChange={(e) => resetPage(setAction)(e.target.value)} className="w-48">
              <option value="">All actions</option>
              {actions.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </Select>
          </FilterLabel>
          <FilterLabel label="Actor">
            <Select value={actorId} onChange={(e) => resetPage(setActorId)(e.target.value)} className="w-52">
              <option value="">All users</option>
              {actors.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </Select>
          </FilterLabel>
        </div>
      </div>

      {exportError && <p role="alert" className="mt-3 text-[13px] text-danger">{exportError}</p>}

      {!data ? (
        <div className="mt-4">
          <LoadState loading={loading} error={error} onRetry={reload} label="the audit log" />
        </div>
      ) : (
      <Card className="mt-4">
        <Table>
          <thead>
            <tr>
              <Th className="w-10" />
              <Th>
                <button type="button" onClick={() => setSortDesc(!sortDesc)} className="inline-flex items-center gap-1 uppercase hover:text-ink">
                  Time <span className="text-subtle">{sortDesc ? "↓" : "↑"}</span>
                </button>
              </Th>
              <Th>Actor</Th>
              <Th>Action</Th>
              <Th>Entity</Th>
              <Th>Reason</Th>
              <Th>IP</Th>
              <Th>Changes</Th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <Fragment key={g.day}>
                <tr>
                  <td colSpan={COLS} className="border-b border-line bg-[#f9fbfe] px-4 py-2">
                    <span className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wide text-primary">
                      <span className="h-2 w-2 rounded-full bg-primary" />
                      {dayLabel(g.day, TODAY)}
                      <span className="font-normal normal-case tracking-normal text-muted">· {g.logs.length} event{g.logs.length > 1 ? "s" : ""}</span>
                    </span>
                  </td>
                </tr>
                {g.logs.map((l) => (
                  <AuditRow key={l.id} log={l} open={expanded.has(l.id)} onToggle={() => toggle(l.id)} />
                ))}
              </Fragment>
            ))}
            {!rows.length && (
              <tr>
                <Td colSpan={COLS}>
                  <EmptyState icon={<ScrollText size={28} />} title="No audit entries" text="Try a longer time range or clear a filter." />
                </Td>
              </tr>
            )}
          </tbody>
        </Table>
        <Pagination page={page} pageSize={PAGE_SIZE} total={rows.length} onPage={setPage} />
      </Card>
      )}
    </>
  );
}

function HeroStat({ value, label }: { value: number; label: string }) {
  return (
    <div className="text-center">
      <p className="text-[30px] font-semibold leading-9 tracking-tight tabular-nums">{value.toLocaleString("en-IN")}</p>
      <p className="text-[11.5px] font-medium uppercase tracking-wider text-white/70">{label}</p>
    </div>
  );
}

function FilterLabel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[12px] font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}

function AuditRow({ log, open, onToggle }: { log: AuditLog; open: boolean; onToggle: () => void }) {
  const actor = log.actorId ? { fullName: log.actorName ?? "Unknown", role: log.actorRole ?? null } : null;
  const href = entityHref(log);
  const keys = changedKeys(log);
  return (
    <>
      <tr onClick={onToggle} className={cn("cursor-pointer transition-colors hover:bg-[#f9fbfe]", open && "bg-[#f9fbfe]")}>
        <Td className="w-10 pr-0">
          <button
            type="button"
            aria-expanded={open}
            aria-label={open ? "Hide changes" : "Show changes"}
            className="flex h-7 w-7 items-center justify-center rounded-[6px] text-subtle hover:bg-porcelain hover:text-ink"
          >
            {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>
        </Td>
        <Td>
          <span className="font-medium">{timeFmt.format(new Date(log.createdAt)).toUpperCase()}</span>
          <span className="block text-[12px] text-muted">#{log.id}</span>
        </Td>
        <Td>
          {actor ? (
            <PersonCell name={actor.fullName} sub={actor.role ? fmtRole(actor.role) : ""} size={30} />
          ) : (
            <span>
              <span className="block font-medium text-muted">Unknown</span>
              <span className="block text-[12px] text-subtle">Not signed in</span>
            </span>
          )}
        </Td>
        <Td>
          <Badge tone={actionTone(log.action)}>{log.action}</Badge>
        </Td>
        <Td>
          <span className="block text-[11.5px] font-semibold uppercase tracking-wide text-muted">{humanize(log.entityType)}</span>
          {href ? (
            <Link href={href} onClick={(e) => e.stopPropagation()} className="font-medium text-primary hover:underline">
              {log.entityLabel}
            </Link>
          ) : (
            <span className="font-medium">{log.entityLabel}</span>
          )}
        </Td>
        <Td className="max-w-[200px] truncate text-muted">
          <span title={log.reason ?? undefined}>{log.reason ?? "–"}</span>
        </Td>
        <Td className="font-mono text-[12.5px] text-muted">{log.ipAddress}</Td>
        <Td className="text-muted">
          {keys.length ? (
            <span className="font-medium text-primary" title={keys.join(", ")}>
              {keys.length} field{keys.length > 1 ? "s" : ""}
            </span>
          ) : (
            "–"
          )}
        </Td>
      </tr>
      {open && (
        <tr>
          <td colSpan={COLS} className="border-b border-line bg-[#f9fbfe] px-6 pb-4 pt-1">
            <div className="grid gap-4 pl-8 xl:grid-cols-[minmax(0,1fr)_260px]">
              <AuditDiff log={log} />
              <div className="space-y-1.5 text-[12.5px]">
                <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-muted">Entry</p>
                <Meta label="Entity" value={`${log.entityType} · ${log.entityId}`} />
                <Meta label="Recorded at" value={`${fmtDateOfIso(log.createdAt)}, ${timeFmt.format(new Date(log.createdAt)).toUpperCase()}`} />
                <Meta label="Reason" value={log.reason ?? "–"} />
                <Meta label="IP address" value={log.ipAddress} />
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium text-ink">{value}</span>
    </div>
  );
}
