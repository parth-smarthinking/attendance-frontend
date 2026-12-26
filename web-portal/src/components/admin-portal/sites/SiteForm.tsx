"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Circle as CircleIcon, CircleCheck, Crosshair, Loader2, MapPin as MapPinIcon, Pentagon, RotateCcw, Search, Trash2, Undo2, X } from "lucide-react";

import { GeoMap, distanceM, insidePolygon, type MapFence, type MapPin } from "@/components/shared/map/GeoMap";
import { Badge, Button, Card, Field, Input, Segmented, Toggle } from "@/components/shared/ui";
import { cn } from "@/lib/cn";
import { createSite, updateSite } from "@/lib/admin-portal/api";
import { useRefData } from "@/lib/admin-portal/ref-data";
import { errorMessage, toCreateSiteRequest } from "@/lib/api";
import type { GeofenceType, LatLng, Site } from "@/lib/types";

import { centroid, distanceToPolygonEdgeM } from "./site-utils";

const DEFAULT_CENTER: LatLng = { lat: 23.0225, lng: 72.5714 };
const GLOBAL_ACCURACY_M = 50;

type GeoResult = { display_name: string; lat: string; lon: string };
type Errors = Partial<Record<"code" | "name" | "lat" | "lng" | "radius" | "polygon" | "accuracy" | "window", string>>;

/** W12 — create / edit a site with a circle or polygon geofence. */
export function SiteForm({ site, justCreated = false }: { site?: Site; justCreated?: boolean }) {
  const router = useRouter();
  const isEdit = !!site;
  const { sites } = useRefData();

  const [code, setCode] = useState(site?.code ?? "");
  const [name, setName] = useState(site?.name ?? "");
  const [address, setAddress] = useState(site?.address ?? "");
  const [fenceType, setFenceType] = useState<GeofenceType>(site?.geofenceType ?? "CIRCLE");
  const [lat, setLat] = useState(String(site?.center.lat ?? DEFAULT_CENTER.lat));
  const [lng, setLng] = useState(String(site?.center.lng ?? DEFAULT_CENTER.lng));
  const [radius, setRadius] = useState(site?.radiusM ?? 100);
  const [points, setPoints] = useState<LatLng[]>(site?.polygon ?? []);
  const [closed, setClosed] = useState(!!site?.polygon?.length);
  const [accuracy, setAccuracy] = useState(site?.maxAccuracyM != null ? String(site.maxAccuracyM) : "");
  const [from, setFrom] = useState(site?.allowedFrom ?? "");
  const [to, setTo] = useState(site?.allowedTo ?? "");
  const [active, setActive] = useState((site?.status ?? "ACTIVE") === "ACTIVE");

  const [view, setView] = useState<LatLng>(site?.center ?? DEFAULT_CENTER);
  const [testMode, setTestMode] = useState(false);
  const [testPoint, setTestPoint] = useState<LatLng | null>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeoResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  const [errors, setErrors] = useState<Errors>({});
  const [saved, setSaved] = useState(justCreated);
  // Opened right after creating the site: say "created" until it is saved again.
  const [wasCreated, setWasCreated] = useState(justCreated);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const center: LatLng | null = useMemo(() => {
    if (fenceType === "POLYGON") return points.length ? centroid(points) : null;
    const a = Number(lat);
    const b = Number(lng);
    return lat !== "" && lng !== "" && Number.isFinite(a) && Number.isFinite(b) ? { lat: a, lng: b } : null;
  }, [fenceType, points, lat, lng]);

  const fences: MapFence[] = [];
  if (fenceType === "CIRCLE" && center) {
    fences.push({ id: "draft", name: name || "New site", type: "CIRCLE", center, radiusM: radius, active, highlight: true });
  }
  if (fenceType === "POLYGON" && closed && points.length >= 3 && center) {
    fences.push({ id: "draft", name: name || "New site", type: "POLYGON", center, polygon: points, active, highlight: true });
  }

  const test = useMemo(() => {
    if (!testPoint || !center) return null;
    const fromCentre = distanceM(testPoint, center);
    if (fenceType === "CIRCLE") {
      return { inside: fromCentre <= radius, fromCentre, toEdge: Math.abs(radius - fromCentre) };
    }
    if (points.length < 3) return null;
    return { inside: insidePolygon(testPoint, points), fromCentre, toEdge: distanceToPolygonEdgeM(testPoint, points) };
  }, [testPoint, center, fenceType, radius, points]);

  const pins: MapPin[] = testPoint
    ? [{ id: "test", position: testPoint, color: test?.inside ? "#16a477" : "#d94b55", label: test ? (test.inside ? "Inside" : "Outside") : "Test point" }]
    : [];

  const onMapClick = (p: LatLng) => {
    setSaved(false);
    if (testMode) {
      setTestPoint(p);
      setTestMode(false);
      return;
    }
    if (fenceType === "CIRCLE") {
      setLat(p.lat.toFixed(6));
      setLng(p.lng.toFixed(6));
      setErrors((e) => ({ ...e, lat: undefined, lng: undefined }));
    } else if (!closed && points.length < 50) {
      setPoints((ps) => [...ps, { lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) }]);
      setErrors((e) => ({ ...e, polygon: undefined }));
    }
  };

  const runSearch = async () => {
    if (!query.trim()) return;
    setSearching(true);
    setSearchError("");
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(query.trim())}`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as GeoResult[];
      setResults(data);
    } catch {
      setResults(null);
      setSearchError("Address search failed. Try again or click on the map.");
    } finally {
      setSearching(false);
    }
  };

  const pickResult = (r: GeoResult) => {
    const p = { lat: Number(r.lat), lng: Number(r.lon) };
    setView(p);
    if (fenceType === "CIRCLE") {
      setLat(p.lat.toFixed(6));
      setLng(p.lng.toFixed(6));
    }
    if (!address.trim()) setAddress(r.display_name);
    setResults(null);
  };

  const validate = () => {
    const e: Errors = {};
    const c = code.trim().toUpperCase();
    if (!c) e.code = "Code is required";
    else if (!/^[A-Z0-9_-]{2,20}$/.test(c)) e.code = "2–20 letters, digits, - or _";
    else if (sites.some((s) => s.code.toUpperCase() === c && s.id !== site?.id)) e.code = "Another site already uses this code";
    if (!name.trim()) e.name = "Name is required";
    if (fenceType === "CIRCLE") {
      const a = Number(lat);
      const b = Number(lng);
      if (lat === "" || !Number.isFinite(a) || a < -90 || a > 90) e.lat = "Latitude must be between -90 and 90";
      if (lng === "" || !Number.isFinite(b) || b < -180 || b > 180) e.lng = "Longitude must be between -180 and 180";
      if (!Number.isFinite(radius) || radius < 20 || radius > 2000) e.radius = "Radius must be 20–2000 m";
    } else {
      if (points.length < 3) e.polygon = "Add at least 3 points";
      else if (points.length > 50) e.polygon = "At most 50 points";
      else if (!closed) e.polygon = "Close the polygon before saving";
    }
    if (accuracy !== "") {
      const n = Number(accuracy);
      if (!Number.isInteger(n) || n < 5 || n > 500) e.accuracy = "Whole number 5–500 m, or blank for global";
    }
    if ((from && !to) || (!from && to)) e.window = "Set both From and To, or leave both blank";
    else if (from && to && from === to) e.window = "From and To cannot be the same";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  /** POST /sites or PATCH /sites/:id; a new site opens its edit page once saved. */
  const onSave = async () => {
    setSaved(false);
    setSaveError("");
    if (!validate() || !center) return;
    setSaving(true);
    try {
      const body = toCreateSiteRequest({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        address: address.trim(),
        geofenceType: fenceType,
        center,
        radiusM: fenceType === "CIRCLE" ? radius : null,
        polygon: fenceType === "POLYGON" ? points : null,
        maxAccuracyM: accuracy === "" ? null : Number(accuracy),
        allowedFrom: from || null,
        allowedTo: to || null,
        status: active ? "ACTIVE" : "INACTIVE",
      });
      if (site) {
        await updateSite(site.id, body);
        setWasCreated(false);
        setSaved(true);
      } else {
        const created = await createSite(body);
        router.replace(`/sites/${created.id}?created=1`);
      }
    } catch (e) {
      setSaveError(errorMessage(e, "Couldn't save the site."));
    } finally {
      setSaving(false);
    }
  };

  const switchType = (t: GeofenceType) => {
    setFenceType(t);
    setTestPoint(null);
    setErrors({});
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_400px]">
      {/* Map */}
      <Card className="relative isolate overflow-hidden">
        <div className="absolute left-14 top-3 z-[1000] flex max-sm:right-36 flex-wrap items-center gap-2">
          <div className="rounded-[var(--radius-control)] bg-white/95 px-3 py-1.5 text-[12.5px] text-muted shadow-[var(--shadow-card)]">
            {testMode
              ? "Click anywhere to test a point"
              : fenceType === "CIRCLE"
                ? "Click the map to set the centre"
                : closed
                  ? "Polygon closed. Undo or clear to edit"
                  : `Click to add points (${points.length}/50)`}
          </div>
        </div>
        <div className="absolute right-3 top-3 z-[1000] flex gap-2 max-sm:flex-col max-sm:items-end">
          <Button
            size="sm"
            variant={testMode ? "primary" : "secondary"}
            onClick={() => setTestMode((v) => !v)}
            disabled={!center}
            className="shadow-[var(--shadow-card)]"
          >
            <Crosshair size={14} /> {testMode ? "Cancel test" : "Test point"}
          </Button>
          {testPoint && (
            <Button size="sm" variant="secondary" onClick={() => setTestPoint(null)} className="shadow-[var(--shadow-card)]">
              <X size={14} /> Clear pin
            </Button>
          )}
        </div>
        {test && (
          <div className="absolute bottom-3 left-3 z-[1000] rounded-[var(--radius-card)] border border-line bg-white px-4 py-3 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-2">
              <Badge tone={test.inside ? "green" : "red"} dot>
                {test.inside ? "Inside" : "Outside"}
              </Badge>
              <span className="text-[12px] text-muted">
                {testPoint!.lat.toFixed(5)}, {testPoint!.lng.toFixed(5)}
              </span>
            </div>
            <p className="mt-1.5 text-[13px] text-ink">
              {Math.round(test.fromCentre)} m from centre · {Math.round(test.toEdge)} m {test.inside ? "inside" : "outside"} the boundary
            </p>
          </div>
        )}
        <div className={cn("isolate h-[640px]", testMode && "[&_.leaflet-container]:cursor-crosshair")}>
          <GeoMap
            fences={fences}
            pins={pins}
            center={view}
            zoom={16}
            fitBounds={false}
            onMapClick={onMapClick}
            draftPolygon={fenceType === "POLYGON" && !closed ? points : undefined}
            onDraftClose={() => {
              setClosed(true);
              setErrors((e) => ({ ...e, polygon: undefined }));
            }}
          />
        </div>
      </Card>

      {/* Form panel */}
      <Card className="flex flex-col">
        <div className="border-b border-line px-5 py-4">
          <h3 className="text-[15px] font-semibold text-ink">{isEdit ? "Edit site" : "New site"}</h3>
          <p className="mt-0.5 text-[13px] text-muted">Geofence, accuracy and time window</p>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4" style={{ maxHeight: 560 }}>
          {saved && (
            <div className="flex items-start gap-2 rounded-[var(--radius-control)] border border-success/30 bg-success-soft px-3 py-2.5 text-[13px] text-[#0f7a58]">
              <CircleCheck size={16} className="mt-0.5 shrink-0" />
              <span>
                Site <b>{name.trim()}</b> {isEdit && !wasCreated ? "updated" : "created"} successfully.
              </span>
            </div>
          )}
          {saveError && (
            <div role="alert" className="rounded-[var(--radius-control)] border border-danger/30 bg-danger-soft px-3 py-2.5 text-[13px] text-danger">
              {saveError}
            </div>
          )}

          <div className="grid grid-cols-[120px_1fr] gap-3">
            <Field label="Code" required error={errors.code}>
              <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="HO" maxLength={20} />
            </Field>
            <Field label="Name" required error={errors.name}>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Head Office" />
            </Field>
          </div>

          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-ink">Find address</span>
            <div className="flex gap-2">
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void runSearch();
                  }
                }}
                placeholder="Search a place or address"
              />
              <Button variant="secondary" onClick={() => void runSearch()} disabled={searching || !query.trim()} aria-label="Search address">
                {searching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
              </Button>
            </div>
            {searchError && <p className="mt-1 text-[12px] text-danger">{searchError}</p>}
            {results && (
              <div className="mt-2 overflow-hidden rounded-[var(--radius-control)] border border-line">
                {results.length === 0 ? (
                  <p className="px-3 py-2.5 text-[13px] text-muted">No results found</p>
                ) : (
                  results.map((r, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => pickResult(r)}
                      className="flex w-full items-start gap-2 border-b border-line px-3 py-2 text-left text-[13px] last:border-b-0 hover:bg-porcelain"
                    >
                      <MapPinIcon size={14} className="mt-0.5 shrink-0 text-primary" />
                      <span className="line-clamp-2 text-ink">{r.display_name}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <Field label="Address">
            <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, area, city" />
          </Field>

          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-ink">
              Fence type<span className="ml-0.5 text-danger">*</span>
            </span>
            <Segmented
              value={fenceType}
              onChange={switchType}
              options={[
                { value: "CIRCLE", label: <><CircleIcon size={14} /> Circle</> },
                { value: "POLYGON", label: <><Pentagon size={14} /> Polygon</> },
              ]}
            />
          </div>

          {fenceType === "CIRCLE" ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Latitude" required error={errors.lat}>
                  <Input value={lat} onChange={(e) => setLat(e.target.value)} onBlur={() => center && setView(center)} inputMode="decimal" />
                </Field>
                <Field label="Longitude" required error={errors.lng}>
                  <Input value={lng} onChange={(e) => setLng(e.target.value)} onBlur={() => center && setView(center)} inputMode="decimal" />
                </Field>
              </div>
              <Field label="Radius" required error={errors.radius} hint="20 – 2000 m">
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={20}
                    max={2000}
                    step={10}
                    value={Math.min(2000, Math.max(20, radius || 20))}
                    onChange={(e) => setRadius(Number(e.target.value))}
                    className="h-1.5 flex-1 cursor-pointer accent-[#2864c5]"
                    aria-label="Radius slider"
                  />
                  <div className="relative w-28">
                    <Input type="number" min={20} max={2000} value={Number.isFinite(radius) ? radius : ""} onChange={(e) => setRadius(e.target.valueAsNumber)} className="pr-8" />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-subtle">m</span>
                  </div>
                </div>
              </Field>
            </>
          ) : (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[13px] font-medium text-ink">
                  Polygon points<span className="ml-0.5 text-danger">*</span>
                </span>
                <Badge tone={closed ? "green" : points.length >= 3 ? "blue" : "grey"}>
                  {points.length} / 50 {closed ? "· closed" : ""}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!points.length}
                  onClick={() => {
                    if (closed) setClosed(false);
                    else setPoints((ps) => ps.slice(0, -1));
                  }}
                >
                  <Undo2 size={14} /> {closed ? "Reopen" : "Undo last point"}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!points.length}
                  onClick={() => {
                    setPoints([]);
                    setClosed(false);
                    setTestPoint(null);
                  }}
                >
                  <Trash2 size={14} /> Clear
                </Button>
                <Button size="sm" disabled={closed || points.length < 3 || points.length > 50} onClick={() => setClosed(true)}>
                  <RotateCcw size={14} /> Close polygon
                </Button>
              </div>
              {errors.polygon ? (
                <p className="mt-1.5 text-[12px] text-danger">{errors.polygon}</p>
              ) : (
                <p className="mt-1.5 text-[12px] text-muted">Click the map to add 3–50 points, then click the first (green) point or “Close polygon” to finish.</p>
              )}
            </div>
          )}

          <Field label="Accuracy limit (m)" error={errors.accuracy} hint={`For live tracking only; it doesn't block check-in. Leave blank to use the global limit (${GLOBAL_ACCURACY_M} m)`}>
            <Input type="number" min={5} max={500} value={accuracy} onChange={(e) => setAccuracy(e.target.value)} placeholder={`Global (${GLOBAL_ACCURACY_M} m)`} />
          </Field>

          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-ink">Allowed time window</span>
            <div className="grid grid-cols-2 gap-3">
              <Input type="time" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Allowed from" />
              <Input type="time" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Allowed to" />
            </div>
            {errors.window ? (
              <p className="mt-1 text-[12px] text-danger">{errors.window}</p>
            ) : (
              <p className="mt-1 text-[12px] text-muted">Blank = punches allowed any time</p>
            )}
          </div>

          <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-line px-3 py-2.5">
            <div>
              <p className="text-[13px] font-medium text-ink">Status</p>
              <p className="text-[12px] text-muted">Inactive sites reject all punches</p>
            </div>
            <Toggle checked={active} onChange={setActive} label={<span className="w-14 text-[13px]">{active ? "Active" : "Inactive"}</span>} />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-line px-5 py-3">
          <Button variant="secondary" onClick={() => router.push("/sites")}>
            Cancel
          </Button>
          <Button onClick={onSave} disabled={saving}>{saving ? "Saving…" : isEdit ? "Save changes" : "Save site"}</Button>
        </div>
        {saved && (
          <div className="border-t border-line px-5 py-2.5 text-right text-[13px]">
            <Link href="/sites" className="font-medium text-primary hover:underline">
              Back to sites
            </Link>
          </div>
        )}
      </Card>
    </div>
  );
}
