"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Eye, List, Map as MapIcon, MapPin, Pencil, Plus, Power } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { GeoMap, type MapFence } from "@/components/shared/map/GeoMap";
import { fmtTimeWindow, sitePinColor } from "@/components/admin-portal/sites/site-utils";
import { SortableTh } from "@/components/admin-portal/sites/SortableTh";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FilterBar,
  IconButton,
  LinkButton,
  Modal,
  Pagination,
  SearchInput,
  Segmented,
  Select,
  Table,
  Td,
  Th,
  Tr,
} from "@/components/shared/ui";
import { ActiveBadge } from "@/components/shared/ui/status";
import { cn } from "@/lib/cn";
import { errorNotice, LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { listSites, updateSite } from "@/lib/admin-portal/api";
import { useAsync } from "@/lib/use-async";
import type { Site } from "@/lib/types";

type View = "map" | "table";
type SortKey = "code" | "name";
const PAGE_SIZE = 10;

/** W11 — Sites list: map with all fences + side list, or the BRD table. */
export default function SitesPage() {
  const { data, error, loading, reload } = useAsync(listSites, []);
  const sites = useMemo<Site[]>(() => data ?? [], [data]);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<View>("map");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "code", dir: 1 });
  const [page, setPage] = useState(1);
  const [confirm, setConfirm] = useState<Site | null>(null);

  const colorOf = useMemo(() => {
    const m = new Map<string, string>();
    sites.forEach((s, i) => m.set(s.id, sitePinColor(s, i)));
    return m;
  }, [sites]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sites
      .filter((s) => !q || `${s.code} ${s.name} ${s.address}`.toLowerCase().includes(q))
      .filter((s) => !typeFilter || s.geofenceType === typeFilter)
      .filter((s) => !statusFilter || s.status === statusFilter);
  }, [sites, query, typeFilter, statusFilter]);

  const sorted = useMemo(
    () => [...filtered].sort((a, b) => a[sort.key].localeCompare(b[sort.key]) * sort.dir),
    [filtered, sort],
  );
  const pageRows = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const selected = sites.find((s) => s.id === selectedId) ?? null;
  const fences: MapFence[] = sites.map((s) => ({
    id: s.id,
    name: s.name,
    type: s.geofenceType,
    center: s.center,
    radiusM: s.radiusM,
    polygon: s.polygon,
    active: s.status === "ACTIVE",
    highlight: s.id === selectedId,
  }));

  const toggleSort = (key: SortKey) => {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }));
    setPage(1);
  };

  const applyStatusChange = async () => {
    if (!confirm) return;
    const next = confirm.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    setBusy(true);
    try {
      await updateSite(confirm.id, { status: next });
      setNotice({ tone: "success", text: `Site "${confirm.name}" ${next === "ACTIVE" ? "activated" : "deactivated"}.` });
      reload();
    } catch (e) {
      setNotice(errorNotice(e, "Couldn't change the site."));
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const viewOnMap = (id: string) => {
    setSelectedId(id);
    setView("map");
  };

  return (
    <>
      <PageHeader
        title="Sites"
        subtitle="Work locations and their geofences"
        breadcrumbs={[{ label: "Sites" }]}
        actions={
          <>
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: "map", label: <><MapIcon size={14} /> Map</> },
                { value: "table", label: <><List size={14} /> Table</> },
              ]}
            />
            <LinkButton href="/sites/new">
              <Plus size={16} /> Add a site
            </LinkButton>
          </>
        }
      />

      <PageNotice notice={notice} onDismiss={() => setNotice(null)} />

      {!data ? (
        <LoadState loading={loading} error={error} onRetry={reload} label="sites" />
      ) : view === "map" ? (
        <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
          <Card className="overflow-hidden">
            <div className="isolate h-[660px]">
              <GeoMap
                fences={fences}
                fitBounds={!selected}
                center={selected?.center}
                zoom={16}
                onFenceClick={setSelectedId}
              />
            </div>
          </Card>

          <Card className="flex max-h-[660px] flex-col">
            <div className="space-y-3 border-b border-line p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-ink">All sites</h3>
                <span className="text-[12.5px] text-muted">{filtered.length} of {sites.length}</span>
              </div>
              <LinkButton href="/sites/new" className="w-full">
                <Plus size={16} /> Add a site
              </LinkButton>
              <SearchInput value={query} onChange={setQuery} placeholder="Search sites" />
              {selected && (
                <button type="button" onClick={() => setSelectedId(null)} className="text-[12.5px] font-medium text-primary hover:underline">
                  Show all sites on map
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <EmptyState icon={<MapPin size={28} />} title="No sites match" text="Try a different search." />
              ) : (
                filtered.map((s) => {
                  const isSel = s.id === selectedId;
                  return (
                    <div
                      key={s.id}
                      className={cn(
                        "group flex items-start gap-3 rounded-[var(--radius-control)] px-3 py-3 transition-colors",
                        isSel ? "bg-primary-soft ring-1 ring-primary/30" : "hover:bg-porcelain",
                      )}
                    >
                      <button type="button" onClick={() => setSelectedId(isSel ? null : s.id)} className="flex min-w-0 flex-1 items-start gap-3 text-left">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white"
                          style={{ background: colorOf.get(s.id) }}
                        >
                          <MapPin size={18} />
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-2">
                            <span className={cn("truncate text-[14px] font-medium", isSel ? "text-primary" : "text-ink")}>{s.name}</span>
                            {s.status === "INACTIVE" && <Badge tone="grey">Inactive</Badge>}
                          </span>
                          <span className="mt-0.5 block text-[12.5px] leading-snug text-muted">{s.address}</span>
                          <span className="mt-1 block text-[12px] text-subtle">
                            {s.code} · {s.geofenceType === "CIRCLE" ? `Circle ${s.radiusM} m` : `Polygon ${s.polygon?.length ?? 0} pts`} · {s.assignedUsers} users
                          </span>
                        </span>
                      </button>
                      <Link
                        href={`/sites/${s.id}`}
                        aria-label={`Edit ${s.name}`}
                        className="mt-1 rounded-[6px] p-1.5 text-subtle opacity-0 transition-opacity hover:bg-white hover:text-primary group-hover:opacity-100"
                      >
                        <Pencil size={15} />
                      </Link>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      ) : (
        <Card>
          <FilterBar>
            <SearchInput
              value={query}
              onChange={(v) => {
                setQuery(v);
                setPage(1);
              }}
              placeholder="Search code, name or address"
              className="w-72"
            />
            <Select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }} className="w-40">
              <option value="">All fence types</option>
              <option value="CIRCLE">Circle</option>
              <option value="POLYGON">Polygon</option>
            </Select>
            <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="w-36">
              <option value="">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </Select>
          </FilterBar>
          <Table>
            <thead>
              <tr>
                <SortableTh active={sort.key === "code"} dir={sort.dir} onClick={() => toggleSort("code")}>Code</SortableTh>
                <SortableTh active={sort.key === "name"} dir={sort.dir} onClick={() => toggleSort("name")}>Name</SortableTh>
                <Th>Address</Th>
                <Th>Fence type</Th>
                <Th>Radius (m)</Th>
                <Th>Accuracy limit (m)</Th>
                <Th>Time window</Th>
                <Th>Assigned users</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 ? (
                <tr>
                  <Td colSpan={10}>
                    <EmptyState icon={<MapPin size={28} />} title="No sites found" text="Adjust the filters or add a site." />
                  </Td>
                </tr>
              ) : (
                pageRows.map((s) => (
                  <Tr key={s.id}>
                    <Td className="font-medium">{s.code}</Td>
                    <Td>
                      <span className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: colorOf.get(s.id) }} />
                        <Link href={`/sites/${s.id}`} className="font-medium hover:text-primary">{s.name}</Link>
                      </span>
                    </Td>
                    <Td className="max-w-[240px] truncate text-muted">{s.address}</Td>
                    <Td>
                      <Badge tone={s.geofenceType === "CIRCLE" ? "blue" : "navy"}>{s.geofenceType}</Badge>
                    </Td>
                    <Td>{s.radiusM ?? "–"}</Td>
                    <Td>{s.maxAccuracyM ?? <span className="text-muted">Global</span>}</Td>
                    <Td className={cn(!s.allowedFrom && "text-muted")}>{fmtTimeWindow(s.allowedFrom, s.allowedTo)}</Td>
                    <Td>{s.assignedUsers}</Td>
                    <Td>
                      <ActiveBadge active={s.status === "ACTIVE"} />
                    </Td>
                    <Td className="text-right">
                      <span className="inline-flex items-center gap-0.5">
                        <IconButton aria-label="View on map" title="View on map" onClick={() => viewOnMap(s.id)} className="h-8 w-8">
                          <Eye size={16} />
                        </IconButton>
                        <Link
                          href={`/sites/${s.id}`}
                          aria-label="Edit"
                          title="Edit"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] text-muted hover:bg-porcelain hover:text-ink"
                        >
                          <Pencil size={16} />
                        </Link>
                        <IconButton
                          aria-label={s.status === "ACTIVE" ? "Deactivate" : "Activate"}
                          title={s.status === "ACTIVE" ? "Deactivate" : "Activate"}
                          onClick={() => setConfirm(s)}
                          className={cn("h-8 w-8", s.status === "ACTIVE" ? "hover:text-danger" : "hover:text-success")}
                        >
                          <Power size={16} />
                        </IconButton>
                      </span>
                    </Td>
                  </Tr>
                ))
              )}
            </tbody>
          </Table>
          <Pagination page={page} pageSize={PAGE_SIZE} total={sorted.length} onPage={setPage} />
        </Card>
      )}

      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm?.status === "ACTIVE" ? "Deactivate site?" : "Activate site?"}
        subtitle={confirm ? `${confirm.code} · ${confirm.name}` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>Cancel</Button>
            <Button variant={confirm?.status === "ACTIVE" ? "danger" : "success"} onClick={applyStatusChange} disabled={busy}>
              {confirm?.status === "ACTIVE" ? "Deactivate" : "Activate"}
            </Button>
          </>
        }
      >
        {confirm?.status === "ACTIVE" ? (
          <p className="text-[14px] text-muted">
            Employees will no longer be able to check in or out at this site.
            {confirm.assignedUsers > 0 && (
              <> <b className="text-ink">{confirm.assignedUsers} users</b> are currently assigned to it.</>
            )}
          </p>
        ) : (
          <p className="text-[14px] text-muted">The geofence will accept punches again.</p>
        )}
      </Modal>
    </>
  );
}
