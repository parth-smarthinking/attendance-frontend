"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Clock3, MapPinCheck, MapPinX, RefreshCw, RotateCcw, UsersRound, X } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Button, Card, EmptyState, KpiCard, PersonCell, SearchInput, Select, Toggle } from "@/components/shared/ui";
import { StatusBadge } from "@/components/shared/ui/status";
import { GeoMap, type MapFence, type MapPin } from "@/components/shared/map/GeoMap";
import { BatteryCell, InsideBadge, LastSeen, PIN_GREEN, PIN_RED, SelectedPanel, agoLabel, pinColor } from "@/components/admin-portal/live-map/LiveMapParts";
import { cn } from "@/lib/cn";
import { fmtTime } from "@/lib/format";
import { departments, siteById, sites, userById } from "@/lib/mock-data";
import { isStale, LIVE_NOW, livePositions, STALE_AFTER_MIN } from "@/lib/mock-livemap";
import type { LivePosition } from "@/lib/types";

type View = "ALL" | "INSIDE" | "OUTSIDE" | "STALE";

const REFRESH_MS = 60_000;
const refreshFmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
const isInside = (p: LivePosition) => !!p.insideSiteId && !isStale(p);
/** Problems first (outside, then stale), then by name. */
const rank = (p: LivePosition) => (!p.insideSiteId ? 0 : isStale(p) ? 1 : 2);

/** Phase 2 — Live map (BRD 9.4, MAP-01): latest position of every checked-in employee. */
export default function LiveMapPage() {
  const router = useRouter();
  const userParam = useSearchParams().get("user");

  const [query, setQuery] = useState("");
  const [siteId, setSiteId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [view, setView] = useState<View>("ALL");
  // undefined = follow ?user= from the URL (e.g. "Open in live map" from Alerts)
  const [selectedState, setSelectedState] = useState<string | null | undefined>(undefined);
  const selectedId = selectedState === undefined ? userParam : selectedState;
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshedAt, setRefreshedAt] = useState<number | null>(null);
  const [positions, setPositions] = useState<LivePosition[]>(livePositions);
  const rowRefs = useRef(new Map<string, HTMLTableRowElement>());

  // Mock refresh: re-reads the demo data. With the backend this calls GET /live-map
  // and listens to Socket.IO `ping.received` (BRD 9.3).
  const refresh = () => {
    setPositions([...livePositions]);
    setRefreshedAt(Date.now());
  };

  useEffect(() => {
    const first = setTimeout(() => setRefreshedAt(Date.now()), 0);
    return () => clearTimeout(first);
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(() => {
      setPositions([...livePositions]);
      setRefreshedAt(Date.now());
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, [autoRefresh]);

  const base = useMemo(() => {
    const q = query.trim().toLowerCase();
    return positions.filter((p) => {
      const u = userById(p.userId);
      if (!u) return false;
      if (siteId && p.siteId !== siteId && p.insideSiteId !== siteId) return false;
      if (departmentId && u.departmentId !== departmentId) return false;
      if (q && !`${u.fullName} ${u.employeeCode}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [positions, siteId, departmentId, query]);

  const counts = {
    all: base.length,
    inside: base.filter(isInside).length,
    outside: base.filter((p) => !p.insideSiteId).length,
    stale: base.filter(isStale).length,
  };

  const rows = useMemo(
    () =>
      base
        .filter((p) => view === "ALL" || (view === "INSIDE" ? isInside(p) : view === "OUTSIDE" ? !p.insideSiteId : isStale(p)))
        .sort((a, b) => rank(a) - rank(b) || (userById(a.userId)?.fullName ?? "").localeCompare(userById(b.userId)?.fullName ?? "")),
    [base, view],
  );

  const selected = selectedId ? positions.find((p) => p.userId === selectedId) ?? null : null;
  const selectedNotCheckedIn = selectedId && !selected ? userById(selectedId) : null;

  const select = (id: string | null) => {
    setSelectedState(id);
    if (userParam && id !== userParam) router.replace("/live-map", { scroll: false });
  };

  // Keep the selected row visible when it is picked on the map.
  useEffect(() => {
    if (selectedId) rowRefs.current.get(selectedId)?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  const fences: MapFence[] = sites
    .filter((s) => s.status === "ACTIVE" && (!siteId || s.id === siteId))
    .map((s) => ({ id: s.id, name: s.name, type: s.geofenceType, center: s.center, radiusM: s.radiusM, polygon: s.polygon, highlight: s.id === siteId }));

  const visible = selected && !rows.includes(selected) ? [...rows, selected] : rows;
  const pins: MapPin[] = visible.map((p) => {
    const u = userById(p.userId);
    const where = p.insideSiteId ? `inside ${siteById(p.insideSiteId)?.name}` : `${p.distanceM.toLocaleString("en-IN")} m outside`;
    const isSel = p.userId === selectedId;
    return {
      id: p.userId,
      position: p.position,
      color: pinColor(p),
      radius: isSel ? 11 : 7,
      accuracyM: isSel ? p.accuracyM : null,
      label: `${u?.fullName ?? ""} · ${where} · ${agoLabel(p.lastSeenAt)}`,
    };
  });

  const filtersActive = query || siteId || departmentId || view !== "ALL";
  const reset = () => {
    setQuery("");
    setSiteId("");
    setDepartmentId("");
    setView("ALL");
  };
  const pickView = (v: View) => setView(view === v && v !== "ALL" ? "ALL" : v);

  return (
    <>
      <PageHeader
        title="Live map"
        subtitle={`Latest position of every checked-in employee, from location pings or the check-in punch. Positions as of ${fmtTime(LIVE_NOW)}.`}
        breadcrumbs={[{ label: "Workflows" }, { label: "Live map" }]}
        actions={
          <>
            <span className="text-[12.5px] text-muted" aria-live="polite">
              {refreshedAt ? `Refreshed ${refreshFmt.format(refreshedAt).toUpperCase()}` : "Loading…"}
            </span>
            <Toggle checked={autoRefresh} onChange={setAutoRefresh} label={<span className="text-[13px]">Auto-refresh 60 s</span>} />
            <Button variant="secondary" onClick={refresh}>
              <RefreshCw size={16} /> Refresh
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Checked in" value={counts.all} sub="Shown on the map" icon={<UsersRound size={18} />} tone="blue" active={view === "ALL"} onClick={() => pickView("ALL")} />
        <KpiCard label="Inside site" value={counts.inside} sub="Green pins" icon={<MapPinCheck size={18} />} tone="green" active={view === "INSIDE"} onClick={() => pickView("INSIDE")} />
        <KpiCard label="Outside site" value={counts.outside} sub="Red pins, outside every fence" icon={<MapPinX size={18} />} tone="red" active={view === "OUTSIDE"} onClick={() => pickView("OUTSIDE")} />
        <KpiCard label={`Stale > ${STALE_AFTER_MIN} min`} value={counts.stale} sub="Red pins, no recent update" icon={<Clock3 size={18} />} tone="amber" active={view === "STALE"} onClick={() => pickView("STALE")} />
      </div>

      {selectedNotCheckedIn && (
        <div className="mt-6 flex items-center gap-2 rounded-[var(--radius-control)] border border-line bg-porcelain px-4 py-2.5 text-[13.5px] text-muted">
          <span>
            <span className="font-medium text-ink">{selectedNotCheckedIn.fullName}</span> is not checked in right now, so there is no live position.
          </span>
          <button type="button" aria-label="Dismiss" onClick={() => select(null)} className="ml-auto rounded p-0.5 hover:bg-white">
            <X size={15} />
          </button>
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_560px]">
        {/* Map */}
        <Card className="relative h-[640px] overflow-hidden">
          <GeoMap
            fences={fences}
            pins={pins}
            fitBounds={!selected}
            center={selected?.position}
            zoom={selected ? 17 : 13}
            onPinClick={(id) => select(id === selectedId ? null : id)}
          />
          <div className="pointer-events-none absolute right-3 top-3 z-[500] rounded-[var(--radius-control)] border border-line bg-white/95 px-3 py-2 text-[12px] shadow-sm">
            <p className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: PIN_GREEN }} /> Inside site</p>
            <p className="mt-1 flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: PIN_RED }} /> Outside or stale &gt; {STALE_AFTER_MIN} min</p>
          </div>
          {selected && <SelectedPanel p={selected} onClear={() => select(null)} />}
        </Card>

        {/* Side list */}
        <Card className="flex h-[640px] flex-col">
          <div className="space-y-3 border-b border-line px-4 py-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold">Checked-in employees</h3>
              <span className="text-[13px] text-muted">{rows.length} shown</span>
            </div>
            <SearchInput value={query} onChange={setQuery} placeholder="Search name or code" />
            <div className="flex gap-2">
              <Select value={siteId} onChange={(e) => setSiteId(e.target.value)} aria-label="Site">
                <option value="">All sites</option>
                {sites.filter((s) => s.status === "ACTIVE").map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </Select>
              <Select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} aria-label="Department">
                <option value="">All departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </Select>
              {filtersActive && (
                <Button variant="ghost" size="sm" onClick={reset} className="h-10 shrink-0">
                  <RotateCcw size={14} /> Reset
                </Button>
              )}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-auto">
            {!rows.length ? (
              <EmptyState icon={<UsersRound size={28} />} title="No one to show" text="No checked-in employee matches these filters." />
            ) : (
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr>
                    {["Name", "Status", "Site", "Last seen", "Battery", "Inside / Outside"].map((h) => (
                      <th key={h} className="sticky top-0 z-10 whitespace-nowrap border-b border-line bg-[#f8fafd] px-3 py-2.5 text-[11.5px] font-semibold uppercase tracking-wide text-muted">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => {
                    const u = userById(p.userId)!;
                    const isSel = p.userId === selectedId;
                    return (
                      <tr
                        key={p.userId}
                        ref={(el) => {
                          if (el) rowRefs.current.set(p.userId, el);
                          else rowRefs.current.delete(p.userId);
                        }}
                        onClick={() => select(isSel ? null : p.userId)}
                        aria-selected={isSel}
                        className={cn("cursor-pointer transition-colors", isSel ? "bg-primary-soft" : "hover:bg-[#f9fbfe]")}
                      >
                        <td className="border-b border-line px-3 py-2.5">
                          <span className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: pinColor(p) }} aria-hidden />
                            <PersonCell name={u.fullName} sub={u.employeeCode} size={28} />
                          </span>
                        </td>
                        <td className="whitespace-nowrap border-b border-line px-3 py-2.5"><StatusBadge status={p.status} /></td>
                        <td className="whitespace-nowrap border-b border-line px-3 py-2.5 text-muted">{siteById(p.siteId)?.name ?? "–"}</td>
                        <td className="whitespace-nowrap border-b border-line px-3 py-2.5"><LastSeen p={p} /></td>
                        <td className="whitespace-nowrap border-b border-line px-3 py-2.5"><BatteryCell pct={p.batteryPct} /></td>
                        <td className="whitespace-nowrap border-b border-line px-3 py-2.5">
                          <InsideBadge p={p} />
                          {!p.locationEnabled && <span className="mt-0.5 block text-[11.5px] text-[#a86a10]">Location off</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
