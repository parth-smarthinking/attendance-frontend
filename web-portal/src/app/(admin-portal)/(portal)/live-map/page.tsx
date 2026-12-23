"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Clock3, MapPinCheck, MapPinX, RefreshCw, RotateCcw, UsersRound, X } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Button, Card, EmptyState, KpiCard, PersonCell, SearchInput, Select, Toggle } from "@/components/shared/ui";
import { StatusBadge } from "@/components/shared/ui/status";
import { GeoMap, type MapFence, type MapPath, type MapPin } from "@/components/shared/map/GeoMap";
import {
  BatteryCell,
  InsideBadge,
  LastSeen,
  PIN_GREEN,
  PIN_RED,
  PIN_TRAVEL,
  SignalBadge,
  STALE_AFTER_MIN,
  SelectedPanel,
  agoLabel,
  distanceFromSite,
  isInside,
  isOutside,
  pinColor,
} from "@/components/admin-portal/live-map/LiveMapParts";
import { LoadState } from "@/components/admin-portal/PageNotice";
import { getDayRoute, getLiveMap, listUsers } from "@/lib/admin-portal/api";
import { useRefData } from "@/lib/admin-portal/ref-data";
import { cn } from "@/lib/cn";
import { useAsync } from "@/lib/use-async";
import type { LivePosition, Site } from "@/lib/types";
import { useDeptScope } from "@/lib/admin-portal/dept-scope";

type View = "ALL" | "INSIDE" | "OUTSIDE" | "STALE";

const REFRESH_MS = 60_000;
const refreshFmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
/** Problems first (outside, then stale or no position), then by name. */
const rank = (p: LivePosition) => (isOutside(p) ? 0 : isInside(p) ? 2 : 1);

/** GET /live-map, stamped with the time it arrived ("x min ago" is measured from it). */
const loadLiveMap = async (f: { site_id?: string; department_id?: string }) => ({ ...(await getLiveMap(f)), fetchedAt: Date.now() });

/** Phase 2 — Live map (BRD 9.4, MAP-01): latest position of every checked-in employee. */
export default function LiveMapPage() {
  const router = useRouter();
  const userParam = useSearchParams().get("user");

  const [query, setQuery] = useState("");
  const [siteId, setSiteId] = useState("");
  const [departmentId, setDepartmentId] = useDeptScope(); // shared with the top-bar department filter
  const [view, setView] = useState<View>("ALL");
  // undefined = follow ?user= from the URL (e.g. "Open in live map" from Alerts)
  const [selectedState, setSelectedState] = useState<string | null | undefined>(undefined);
  const selectedId = selectedState === undefined ? userParam : selectedState;
  const [autoRefresh, setAutoRefresh] = useState(true);
  const rowRefs = useRef(new Map<string, HTMLTableRowElement>());

  // Site and department are filtered by the server; search here.
  const { data, error, loading, reload } = useAsync(
    () => loadLiveMap({ site_id: siteId || undefined, department_id: departmentId || undefined }),
    [siteId, departmentId],
  );
  const positions = useMemo(() => data?.positions ?? [], [data]);
  const now = data?.fetchedAt ?? 0;
  const ref = useRefData();

  // Sites from the response (with fences) first, then the shared list for the rest.
  const siteMap = useMemo(() => {
    const m = new Map<string, Site>(ref.sites.map((s) => [s.id, s]));
    data?.sites.forEach((s) => m.set(s.id, s));
    return m;
  }, [ref.sites, data]);
  const siteById = (id: string | null | undefined) => (id ? siteMap.get(id) : undefined);
  const activeSites = [...siteMap.values()].filter((s) => s.status === "ACTIVE").sort((a, b) => a.name.localeCompare(b.name));

  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(reload, REFRESH_MS);
    return () => clearInterval(id);
  }, [autoRefresh, reload]);

  const base = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? positions.filter((p) => `${p.userName} ${p.employeeCode}`.toLowerCase().includes(q)) : positions;
  }, [positions, query]);

  const counts = {
    all: base.length,
    inside: base.filter(isInside).length,
    outside: base.filter(isOutside).length,
    stale: base.filter((p) => p.stale).length,
  };

  const rows = useMemo(
    () =>
      base
        .filter((p) => view === "ALL" || (view === "INSIDE" ? isInside(p) : view === "OUTSIDE" ? isOutside(p) : p.stale))
        .sort((a, b) => rank(a) - rank(b) || a.userName.localeCompare(b.userName)),
    [base, view],
  );

  const selected = selectedId ? (positions.find((p) => p.userId === selectedId) ?? null) : null;
  // Opened for someone who isn't checked in (e.g. from an alert): look up their name.
  const missingId = selectedId && data && !selected && !siteId && !departmentId ? selectedId : null;
  const { data: missingUser } = useAsync(
    () => (missingId ? listUsers().then((list) => list.find((u) => u.id === missingId) ?? null) : Promise.resolve(null)),
    [missingId],
  );

  // Today's route of the selected person (pings and punches in time order).
  const [routeFor, setRouteFor] = useState<string | null>(null);
  const routeUser = selected && routeFor === selected.userId ? selected.userId : null;
  const { data: route } = useAsync(() => (routeUser ? getDayRoute(routeUser) : Promise.resolve(null)), [routeUser, data?.fetchedAt]);

  const select = (id: string | null) => {
    setSelectedState(id);
    if (id !== routeFor) setRouteFor(null);
    if (userParam && id !== userParam) router.replace("/live-map", { scroll: false });
  };

  // Keep the selected row visible when it is picked on the map.
  useEffect(() => {
    if (selectedId) rowRefs.current.get(selectedId)?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  const fences: MapFence[] = activeSites
    .filter((s) => !siteId || s.id === siteId)
    .map((s) => ({ id: s.id, name: s.name, type: s.geofenceType, center: s.center, radiusM: s.radiusM, polygon: s.polygon, highlight: s.id === siteId }));

  // Places of the selected person's trip that are not sites: their check-in circles.
  const tripFences: MapFence[] = (selected?.travel?.destinations ?? []).flatMap((d) =>
    !d.siteId && d.position ? [{ id: `trip-${d.id}`, name: `${d.name} (trip)`, type: "CIRCLE" as const, center: d.position, radiusM: d.radiusM, color: PIN_TRAVEL }] : [],
  );
  const paths: MapPath[] = routeUser && route ? [{ id: "route", points: route.points.map((p) => p.position), color: PIN_TRAVEL }] : [];
  const routePins: MapPin[] =
    routeUser && route
      ? route.points.map((p, i) => ({
          id: `route-${i}`,
          position: p.position,
          color: p.kind === "PING" ? (p.delayed ? "#a86a10" : "#8a94a6") : "#2864c5",
          radius: p.kind === "PING" ? 4 : 6,
          label: `${p.kind === "PING" ? "Ping" : p.kind.replace("_", " ").toLowerCase()} · ${refreshFmt.format(new Date(p.at))}${p.battery_pct != null ? ` · battery ${p.battery_pct}%` : ""}${p.delayed ? " · sent later (no network)" : ""}`,
        }))
      : [];

  const visible = selected && !rows.includes(selected) ? [...rows, selected] : rows;
  const pins: MapPin[] = visible.flatMap((p) => {
    if (!p.position) return [];
    const site = siteById(p.siteId);
    const distance = distanceFromSite(p, site);
    const where = isOutside(p)
      ? distance != null
        ? `${distance.toLocaleString("en-IN")} m from ${site?.name ?? "site"}`
        : "outside the site"
      : `inside ${site?.name ?? "site"}`;
    const isSel = p.userId === selectedId;
    return [
      {
        id: p.userId,
        position: p.position,
        color: pinColor(p),
        radius: isSel ? 11 : 7,
        accuracyM: isSel ? p.accuracyM : null,
        label: `${p.userName} · ${where} · ${agoLabel(p.positionAt ?? p.lastSeenAt, now)}`,
      },
    ];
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
        subtitle="Last known position of every checked-in employee. With no network, the last place is shown until the phone sends again."
        breadcrumbs={[{ label: "Workflows" }, { label: "Live map" }]}
        actions={
          <>
            <span className="text-[12.5px] text-muted" aria-live="polite">
              {loading ? "Loading…" : data ? `Refreshed ${refreshFmt.format(data.fetchedAt).toUpperCase()}` : ""}
            </span>
            <Toggle checked={autoRefresh} onChange={setAutoRefresh} label={<span className="text-[13px]">Auto-refresh 60 s</span>} />
            <Button variant="secondary" onClick={reload} disabled={loading}>
              <RefreshCw size={16} className={cn(loading && "animate-spin")} /> Refresh
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Checked in" value={counts.all} sub="Shown on the map" icon={<UsersRound size={18} />} tone="blue" active={view === "ALL"} onClick={() => pickView("ALL")} />
        <KpiCard label="Inside site" value={counts.inside} sub="Green pins" icon={<MapPinCheck size={18} />} tone="green" active={view === "INSIDE"} onClick={() => pickView("INSIDE")} />
        <KpiCard label="Outside site" value={counts.outside} sub="Red pins, outside the check-in site" icon={<MapPinX size={18} />} tone="red" active={view === "OUTSIDE"} onClick={() => pickView("OUTSIDE")} />
        <KpiCard label={`Stale > ${STALE_AFTER_MIN} min`} value={counts.stale} sub="Red pins, no recent position" icon={<Clock3 size={18} />} tone="amber" active={view === "STALE"} onClick={() => pickView("STALE")} />
      </div>

      {!data && (
        <div className="mt-6">
          <LoadState loading={loading} error={error} onRetry={reload} label="the live map" />
        </div>
      )}

      {data && error && (
        <p role="alert" className="mt-6 rounded-[var(--radius-control)] border border-danger/30 bg-danger-soft px-4 py-2.5 text-[13.5px] text-danger">
          Couldn&apos;t refresh the live map. Showing the last positions loaded.
        </p>
      )}

      {missingId && (
        <div className="mt-6 flex items-center gap-2 rounded-[var(--radius-control)] border border-line bg-porcelain px-4 py-2.5 text-[13.5px] text-muted">
          <span>
            <span className="font-medium text-ink">{missingUser?.fullName ?? "This employee"}</span> is not checked in right now, so there is no live position.
          </span>
          <button type="button" aria-label="Dismiss" onClick={() => select(null)} className="ml-auto rounded p-0.5 hover:bg-white">
            <X size={15} />
          </button>
        </div>
      )}

      {data && (
        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_560px]">
          {/* Map */}
          <Card className="relative h-[640px] overflow-hidden">
            <GeoMap
              fences={[...fences, ...tripFences]}
              pins={[...routePins, ...pins]}
              paths={paths}
              fitBounds={!selected?.position || paths.length > 0}
              center={selected?.position ?? undefined}
              zoom={selected?.position ? 17 : 13}
              onPinClick={(id) => select(id === selectedId ? null : id)}
            />
            <div className="pointer-events-none absolute right-3 top-3 z-[500] rounded-[var(--radius-control)] border border-line bg-white/95 px-3 py-2 text-[12px] shadow-sm">
              <p className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: PIN_GREEN }} /> Inside site</p>
              <p className="mt-1 flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: PIN_RED }} /> Outside or stale &gt; {STALE_AFTER_MIN} min</p>
              <p className="mt-1 flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: PIN_TRAVEL }} /> On an approved trip</p>
            </div>
            {selected && (
              <SelectedPanel
                p={selected}
                now={now}
                siteById={siteById}
                onClear={() => select(null)}
                routeShown={!!routeUser}
                onRoute={() => setRouteFor(routeUser ? null : selected.userId)}
              />
            )}
            {routeUser && route && (
              <div className="pointer-events-none absolute left-3 top-3 z-[500] rounded-[var(--radius-control)] border border-line bg-white/95 px-3 py-2 text-[12px] shadow-sm">
                <p className="font-medium text-ink">Today&apos;s route · {route.points.length} points</p>
                <p className="mt-1 flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#a86a10]" /> Sent later (no network then)</p>
                {route.gaps > 0 && <p className="mt-1 text-muted">{route.gaps} pings without location (location off)</p>}
              </div>
            )}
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
                  {activeSites.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </Select>
                <Select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} aria-label="Department">
                  <option value="">All departments</option>
                  {ref.departments.map((d) => (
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
                      const isSel = p.userId === selectedId;
                      const site = siteById(p.siteId);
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
                              <PersonCell name={p.userName} sub={p.employeeCode} size={28} />
                            </span>
                          </td>
                          <td className="whitespace-nowrap border-b border-line px-3 py-2.5"><StatusBadge status={p.status} /></td>
                          <td className="whitespace-nowrap border-b border-line px-3 py-2.5 text-muted">{site?.name ?? "–"}</td>
                          <td className="whitespace-nowrap border-b border-line px-3 py-2.5"><LastSeen p={p} now={now} /></td>
                          <td className="whitespace-nowrap border-b border-line px-3 py-2.5"><BatteryCell pct={p.batteryPct} /></td>
                          <td className="whitespace-nowrap border-b border-line px-3 py-2.5">
                            <InsideBadge p={p} distance={distanceFromSite(p, site)} />
                            {p.signal !== "LIVE" && (
                              <span className="mt-1 block">
                                <SignalBadge p={p} now={now} />
                              </span>
                            )}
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
      )}
    </>
  );
}
