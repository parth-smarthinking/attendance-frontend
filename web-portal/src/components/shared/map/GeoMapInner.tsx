"use client";

import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";

import type { LatLng } from "@/lib/types";

export interface MapFence {
  id: string;
  name: string;
  type: "CIRCLE" | "POLYGON";
  center: LatLng;
  radiusM?: number | null;
  polygon?: LatLng[] | null;
  active?: boolean;
  highlight?: boolean;
  /** Outline colour (default: brand blue, grey when inactive). */
  color?: string;
}

/** A line through points in order, e.g. an employee's route for the day. */
export interface MapPath {
  id: string;
  points: LatLng[];
  color?: string;
  dashed?: boolean;
}

export interface MapPin {
  id: string;
  position: LatLng;
  label?: string;
  color?: string;
  radius?: number;
  /** GPS accuracy circle in metres */
  accuracyM?: number | null;
}

export interface GeoMapProps {
  fences?: MapFence[];
  pins?: MapPin[];
  paths?: MapPath[];
  center?: LatLng;
  zoom?: number;
  /** Fit the view to all fences + pins */
  fitBounds?: boolean;
  onMapClick?: (p: LatLng) => void;
  /** Points of a polygon being drawn (shown as an open dashed line) */
  draftPolygon?: LatLng[];
  /** Called when the first point of a draft with 3+ points is clicked (closes the shape). */
  onDraftClose?: () => void;
  onFenceClick?: (id: string) => void;
  /** Optional: called with the pin id when a pin is clicked. */
  onPinClick?: (id: string) => void;
  className?: string;
}

const PRIMARY = "#2864c5";
const GREY = "#8a94a6";
const DEFAULT_CENTER: LatLng = { lat: 23.0225, lng: 72.5714 };

/**
 * Leaflet map driven directly (no react-leaflet).
 *
 * Next.js 16 keeps a page you navigate away from alive in a hidden <Activity> and
 * re-connects its effects when you come back. react-leaflet's child layers re-attach to
 * a map that was already destroyed, which crashes ("reading 'appendChild'"). Here a single
 * effect owns the map: it is created when the component is shown and removed when hidden,
 * and a second effect redraws every layer from props onto whichever map is current.
 */
export default function GeoMapInner({
  fences = [],
  pins = [],
  paths = [],
  center,
  zoom = 15,
  fitBounds = true,
  onMapClick,
  draftPolygon,
  onDraftClose,
  onFenceClick,
  onPinClick,
  className,
}: GeoMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const libRef = useRef<typeof Leaflet | null>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const layerRef = useRef<Leaflet.LayerGroup | null>(null);
  // Bumped each time a map is created, so the draw effect runs against it.
  const [mapVersion, setMapVersion] = useState(0);
  const onMapClickRef = useRef(onMapClick);
  const onFenceClickRef = useRef(onFenceClick);
  const onPinClickRef = useRef(onPinClick);
  const onDraftCloseRef = useRef(onDraftClose);
  const startRef = useRef({ center: center ?? fences[0]?.center ?? pins[0]?.position ?? DEFAULT_CENTER, zoom });

  useEffect(() => {
    onMapClickRef.current = onMapClick;
    onFenceClickRef.current = onFenceClick;
    onPinClickRef.current = onPinClick;
    onDraftCloseRef.current = onDraftClose;
  });

  // 1) Own the map: load Leaflet (it needs `window`), create on show, destroy on hide/unmount.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let cancelled = false;
    let map: Leaflet.Map | null = null;
    let ro: ResizeObserver | null = null;

    import("leaflet").then((mod) => {
      if (cancelled) return;
      const L = (mod.default ?? mod) as typeof Leaflet;
      libRef.current = L;
      const { center: c, zoom: z } = startRef.current;
      map = L.map(el, { scrollWheelZoom: true }).setView([c.lat, c.lng], z);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);
      map.on("click", (e: Leaflet.LeafletMouseEvent) => onMapClickRef.current?.({ lat: e.latlng.lat, lng: e.latlng.lng }));
      layerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;

      // Keep tiles correct if the container is resized (e.g. sidebar, tab switches).
      const m = map;
      ro = new ResizeObserver(() => m.invalidateSize());
      ro.observe(el);
      setMapVersion((v) => v + 1);
    });

    return () => {
      cancelled = true;
      ro?.disconnect();
      if (map) {
        // Leaflet ends zoom animations from an untracked 250 ms timer that still runs after
        // remove() and crashes ("reading '_leaflet_pos'"). Clearing the flag makes it a no-op.
        (map as unknown as { _animatingZoom: boolean })._animatingZoom = false;
        map.stop();
        map.remove();
      }
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  // 2) Draw fences, pins and the polygon draft from props.
  const dataKey = JSON.stringify([fences, pins, paths, draftPolygon ?? null]);
  useEffect(() => {
    const L = libRef.current;
    const map = mapRef.current;
    const group = layerRef.current;
    if (!L || !map || !group) return;
    group.clearLayers();

    const boundsPts: Leaflet.LatLngTuple[] = [];

    for (const f of fences) {
      const color = f.color ?? (f.active === false ? GREY : PRIMARY);
      const style: Leaflet.PathOptions = {
        color,
        weight: f.highlight ? 3 : 2,
        fillColor: color,
        fillOpacity: f.highlight ? 0.18 : 0.1,
        dashArray: f.active === false ? "6 6" : undefined,
      };
      const shape =
        f.type === "POLYGON" && f.polygon?.length
          ? L.polygon(f.polygon.map((p) => [p.lat, p.lng] as Leaflet.LatLngTuple), style)
          : L.circle([f.center.lat, f.center.lng], { ...style, radius: f.radiusM ?? 100 });
      shape.bindTooltip(f.name);
      shape.on("click", (e) => {
        if (!onFenceClickRef.current) return;
        L.DomEvent.stopPropagation(e);
        onFenceClickRef.current(f.id);
      });
      shape.addTo(group);
      L.circleMarker([f.center.lat, f.center.lng], { radius: 4, color: "#fff", weight: 2, fillColor: color, fillOpacity: 1, interactive: false }).addTo(group);

      if (f.type === "POLYGON" && f.polygon?.length) f.polygon.forEach((p) => boundsPts.push([p.lat, p.lng]));
      else {
        const d = (f.radiusM ?? 100) / 111000;
        boundsPts.push([f.center.lat - d, f.center.lng - d], [f.center.lat + d, f.center.lng + d]);
      }
    }

    if (draftPolygon?.length) {
      L.polyline(draftPolygon.map((p) => [p.lat, p.lng] as Leaflet.LatLngTuple), { color: PRIMARY, dashArray: "6 6", weight: 2, interactive: false }).addTo(group);
      const canClose = draftPolygon.length >= 3 && !!onDraftCloseRef.current;
      draftPolygon.forEach((p, i) => {
        const closer = canClose && i === 0;
        const m = L.circleMarker([p.lat, p.lng], {
          radius: closer ? 8 : 5,
          color: "#fff",
          weight: 2,
          fillColor: closer ? "#16a477" : PRIMARY,
          fillOpacity: 1,
          interactive: closer,
          bubblingMouseEvents: !closer,
        }).addTo(group);
        if (closer) {
          m.bindTooltip("Click to close the shape", { direction: "top" });
          m.on("click", (e) => {
            L.DomEvent.stopPropagation(e);
            onDraftCloseRef.current?.();
          });
        }
      });
    }

    for (const path of paths) {
      if (path.points.length < 2) continue;
      const pts = path.points.map((p) => [p.lat, p.lng] as Leaflet.LatLngTuple);
      L.polyline(pts, { color: path.color ?? PRIMARY, weight: 3, opacity: 0.85, dashArray: path.dashed ? "6 6" : undefined, interactive: false }).addTo(group);
      boundsPts.push(...pts);
    }

    for (const p of pins) {
      if (p.accuracyM) {
        L.circle([p.position.lat, p.position.lng], {
          radius: p.accuracyM,
          color: p.color ?? "#16a477",
          weight: 1,
          fillOpacity: 0.08,
          dashArray: "3 4",
          interactive: false,
        }).addTo(group);
      }
      const marker = L.circleMarker([p.position.lat, p.position.lng], {
        radius: p.radius ?? 8,
        color: "#fff",
        weight: 3,
        fillColor: p.color ?? "#16a477",
        fillOpacity: 1,
      });
      if (p.label) marker.bindTooltip(p.label, { direction: "top", offset: [0, -6] });
      marker.on("click", (e) => {
        if (!onPinClickRef.current) return;
        L.DomEvent.stopPropagation(e);
        onPinClickRef.current(p.id);
      });
      marker.addTo(group);
      boundsPts.push([p.position.lat, p.position.lng]);
    }

    if (fitBounds && boundsPts.length) map.fitBounds(boundsPts, { padding: [36, 36], maxZoom: 17, animate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataKey, fitBounds, mapVersion]);

  // 3) Controlled centre when not fitting bounds.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || fitBounds || !center) return;
    map.setView([center.lat, center.lng], zoom ?? map.getZoom(), { animate: false });
  }, [center?.lat, center?.lng, zoom, fitBounds, mapVersion]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={containerRef} className={className} style={{ height: "100%", width: "100%", background: "#eef2f8" }} />;
}
