"use client";

export type { GeoMapProps, MapFence, MapPath, MapPin } from "./GeoMapInner";

/** Leaflet needs `window`, so GeoMapInner loads it inside an effect (client only). */
export { default as GeoMap } from "./GeoMapInner";

export { distanceM, insidePolygon } from "@/lib/geo";
