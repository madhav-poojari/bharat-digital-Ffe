import React, { useCallback, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, GeoJSON, useMap } from "react-leaflet";
import type { FeatureCollection, Feature, Geometry } from "geojson";
import * as L from "leaflet";
import geojsonData from "./maharashtra_districts.geo.json";

/**
 * Very small helper to map a numeric value to a color.
 * We define 5 buckets (low -> high). You may replace with a nicer scale later.
 */
function getColorForValue(v: number, min: number, max: number): string {
  if (isNaN(v)) return "#ccc";
  // clamp
  const clamped = Math.max(min, Math.min(max, v));
  const range = max - min || 1;
  const t = (clamped - min) / range; // 0..1
  // colors from light -> dark
  const palette = ["#fff7ec", "#fee8c8", "#fdd49e", "#fdbb84", "#f03b20"];
  const idx = Math.min(palette.length - 1, Math.floor(t * palette.length));
  return palette[idx];
}

export default function MapView() {
  const geo = geojsonData as FeatureCollection;
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  // compute min/max values for simple linear bucket
  const { minVal, maxVal } = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    (geo.features || []).forEach((f) => {
      const v = Number((f.properties as any)?.value ?? NaN);
      if (!isNaN(v)) {
        min = Math.min(min, v);
        max = Math.max(max, v);
      }
    });
    if (min === Infinity) min = 0;
    if (max === -Infinity) max = 0;
    return { minVal: min, maxVal: max };
  }, [geo]);

  // style function
  const styleFn = (feature?: Feature<Geometry, any>): L.PathOptions => {
    const props = feature?.properties as any | undefined;
    const v = Number(props?.value ?? NaN);
    const fillColor = !isNaN(v) ? getColorForValue(v, minVal, maxVal) : "#ddd";
    return {
      fillColor,
      weight: 1,
      color: "#444",
      fillOpacity: 0.7,
    };
  };

  // keep a stable handler so Leaflet doesn't rebind on every render
  const onEachFeature = useCallback((feature: Feature<Geometry, any>, layer: L.Layer) => {
    const district = (feature.properties as any)?.DISTRICT ?? "Unknown";

    // ensure layer is interactive
    if ((layer as any).options) (layer as any).options.interactive = true;

    // Hover: show tooltip
    layer.on({
      mouseover: (e: L.LeafletMouseEvent) => {
        const lay = e.target as any;
        // style highlight
        lay.setStyle?.({ weight: 2.5, color: "#111", fillOpacity: 0.9 });
        const props = feature.properties as any;
        const v = props?.value ?? "No data";
        const html = `<div style="font-weight:700">${district}</div><div style="font-size:13px">Value: ${v.toLocaleString?.() ?? v}</div>`;
        lay.bindTooltip(html, { sticky: true, direction: "top", opacity: 0.95 }).openTooltip();
      },
      mouseout: (e: L.LeafletMouseEvent) => {
        const lay = e.target as any;
        lay.setStyle?.(styleFn(feature)); // reset style
        try {
          lay.closeTooltip?.();
          lay.unbindTooltip?.();
        } catch {}
      },
      click: (e: L.LeafletMouseEvent) => {
        // set clicked name
        setSelectedName(district);
        // center map on this feature
        const lay = e.target as any;
        if (mapRef.current && lay.getBounds) {
          const bounds = lay.getBounds();
          if (bounds && bounds.isValid && bounds.isValid()) {
            mapRef.current.fitBounds(bounds.pad(1.1), { maxZoom: 9, animate: true });
          }
        }
      },
    });
  }, [minVal, maxVal]);

  // make a ref to map object
  function MapSetup() {
    const map = useMap();
    mapRef.current = map;
    return null;
  }

  return (
    <>
      <div className="info-box">
        <div style={{ fontWeight: 700 }}>Clicked district</div>
        <div style={{ marginTop: 6 }}>{selectedName ?? "Click a district"}</div>
      </div>

      <MapContainer center={[19.5, 75.7]} zoom={6.5} style={{ height: "100vh" }}>
        <MapSetup />
        {/* <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" /> */}
        <GeoJSON data={geo as any} style={styleFn} onEachFeature={onEachFeature} />
      </MapContainer>
    </>
  );
}
