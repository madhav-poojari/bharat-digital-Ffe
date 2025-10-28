import Fuse from "fuse.js";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, GeoJSON, useMap } from "react-leaflet";
import type { FeatureCollection, Feature, Geometry } from "geojson";
import * as L from "leaflet";
import geojsonData from "../maharashtra_districts.geo.json";
import DistrictModal from "./DistrictModal/DistrictModal";
import OverlayModal from "./DistrictModal/OverlayModal";
import { scaleQuantile } from "d3-scale";
import { schemeYlGnBu, schemeYlOrRd } from "d3-scale-chromatic";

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
const API_BASE = (import.meta.env?.VITE_API_BASE as string) || "";
const METRICS: { key: keyof CacheRow; label: string }[] = [
  { key: "total_households_worked", label: "Total Households Worked" },
  { key: "approved_labour_budget", label: "Approved Labour Budget" },
  { key: "total_jobcards_issued", label: "Total JobCards Issued" },
  { key: "persondays_central_liability", label: "Persondays (Central Liability)" },
];
type CacheRow = {
  district_name: string;
  fin_year: string;
  month?: string;
  type: "month" | "year";
  approved_labour_budget: number;
  persondays_central_liability: number;
  total_households_worked: number;
  total_jobcards_issued: number;
  district_code: string;

};

type DistrictProps = {
  // original geojson props + our injected fields (optional)
  DISTRICT?: string;
  ST_NM?: string;
  censuscode?: number;
  district_code: string;
  mgndata?: CacheRow; // for the feature's current-year metrics
};
const nameOverrides: Record<string, string> = {
  // dataset name (normalized) : geojson expected normalized name
  // For example: Chatrapati Sambhaji Nagar => maybe GeoJSON still has AURANGABAD
  "CHATRAPATISAMBHAJINAGAR": "AURANGABAD",
  "DHARASHIV": "OSMANABAD",
  "AHMEDNAGAR": "AHMADNAGAR",
  "BEED": "BID",
  "BULDHANA": "BULDANA",
  "GONDIYA": "GONDIA",
  "RAIGARH": "RAIGAD",
  "GARHCHIROLI": "GADCHIROLI",


  // Parbhani
  //   Mumbai
  //   Akola
  // Chandrapur
  //   Mumbai Suburban

};

function pickCurrentYearRow(rows: CacheRow[] | undefined) {
  if (!rows || rows.length === 0) return null;
  const yr = rows.find((r) => r.type === "year");
  if (yr) return yr;
  return rows[0];
}


function buildApiMap(rows: CacheRow[]) {
  const m = new Map<string, CacheRow[]>();
  rows.forEach((r) => {
    const n = normalizeName(r.district_name);
    const key = nameOverrides[n] ? nameOverrides[n] : n;
    if (!m.has(key)) m.set(key, []);
    m.get(key)!.push(r);
  });
  return m;
}


function normalizeName(s?: string) {
  if (!s) return "";
  return s
    .toUpperCase()
    .replace(/[\u2019'`.,()"-]/g, "") // remove common punctuation
    .replace(/\s+/g, "") // remove spaces
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, ""); // strip accents if any
}

export default function MapView() {
  // const geo = geojsonData as FeatureCollection;
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const [geoUpdateKey, setGeoUpdateKey] = useState(0)
  const [selected, setSelected] = useState<{ feature: Feature<any, any>, mgndata: any } | null>(null);
  // const [modalView, setModalView] = useState<"current"|"12m"|"5y">("current");

  const [geo, setGeo] = useState<FeatureCollection<Geometry, DistrictProps>>(geojsonData as any);
  const [loading, setLoading] = useState(false);
  const [metricKey, setMetricKey] = useState<keyof CacheRow>("total_households_worked");
  const [quantileScale, setQuantileScale] = useState<any | null>(null);
  // const [selectedFeature, setSelectedFeature] = useState<Feature<Geometry, DistrictProps> | null>(null);
  // const [mapInstance, setMapInstance] = useState<L.Map | null>(null);
  // const geoJsonRef = useRef<L.GeoJSON | null>(null);
  // const tooltipRef = useRef<L.Tooltip | null>(null);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (selected) {
      map.dragging.disable();
      map.scrollWheelZoom.disable();
      map.doubleClickZoom.disable();
      map.boxZoom.disable();
      map.keyboard.disable();
      map.touchZoom.disable();
    } else {
      map.dragging.enable();
      map.scrollWheelZoom.enable();
      map.doubleClickZoom.enable();
      map.boxZoom.enable();
      map.keyboard.enable();
      map.touchZoom.enable();
    }
  }, [selected]);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoading(true);
        const resp = await fetch(`${API_BASE}/state/all?state_name=MAHARASHTRA`);
        const j = await resp.json();
        // expects envelope { success, message, data }
        const rows: CacheRow[] = j?.data ?? [];
        const apiMap = buildApiMap(rows);

        // clone features to avoid mutating import in place
        const newFeatures = (geo.features || []).map((f) => {
          const p = { ...(f.properties || {}) } as DistrictProps;
          const normalized = normalizeName(p.DISTRICT);
          const key = nameOverrides[normalized] ? nameOverrides[normalized] : normalized;
          const matches = apiMap.get(key);
          const chosen = pickCurrentYearRow(matches);
          if (chosen) {
            p.district_code = chosen.district_code;
            p.mgndata = chosen;
          }
          return {
            ...f,
            properties: p,
          } as Feature<Geometry, DistrictProps>;
        });

        if (!mounted) return;
        setGeo({ ...geo, features: newFeatures });
        setGeoUpdateKey(prev => prev + 1);
      } catch (err) {
        console.error("failed to load MG-NREGA data:", err);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);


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
  // const styleFn = (feature?: Feature<Geometry, any>): L.PathOptions => {
  //   const props = feature?.properties as any | undefined;
  //   const v = Number(props?.value ?? NaN);
  //   const fillColor = !isNaN(v) ? getColorForValue(v, minVal, maxVal) : "#dddddd";
  //   return {
  //     fillColor,
  //     weight: 1,
  //     color: "#ffffff",
  //     fillOpacity: 1,
  //   };
  // };

  useEffect(() => {
    const vals: number[] = [];
    (geo.features || []).forEach((f) => {
      const v = f.properties?.mgndata?.[metricKey] as unknown as number | undefined;
      if (typeof v === "number" && !Number.isNaN(v)) vals.push(v);
    });
    if (vals.length === 0) {
      setQuantileScale(null);
      return;
    }
    const colors = [...schemeYlGnBu[5]].reverse() as string[];
    const scale = scaleQuantile<string, string>()
      .domain(vals)
      .range(colors); // reverse so dark = high
    setQuantileScale(() => scale);
  }, [geo, metricKey]);

  const styleFn = (feature?: Feature<Geometry, any>): L.PathOptions => {
    const defaultStyle = {
      weight: 1,
      color: "#747574",
      fillOpacity: 0.65,
    } as L.PathOptions;
    const mg = feature?.properties?.mgndata;
    if (!mg || !quantileScale) {
      return { ...defaultStyle, fillColor: "#909190", fillOpacity: 0.4 };
    }
    const v = mg[metricKey] as unknown as number;
    const fillColor = quantileScale(v) ?? "#eee";
    console.log("Fill color is - ", fillColor)
    return { ...defaultStyle, fillColor };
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
        // lay.setStyle?.({ weight: 2.5, color: "#111111", fillOpacity: 0.9 });
        const p = feature.properties.mgndata as any;
        const html = `
          <div style="font-weight:700">${district}</div>
          <div style="font-size:13px">
            District Code: ${p?.district_code ?? ""}<br/>
            Approved Labour Budget: ${p?.approved_labour_budget ?? ""}<br/>
            Persondays (Central Liability): ${p?.persondays_central_liability ?? ""}<br/>
            Total Households Worked: ${p?.total_households_worked ?? ""}<br/>
            Total Jobcards Issued: ${p?.total_jobcards_issued ?? ""}
          </div>
        `;

        lay.bringToFront();
        lay.bindTooltip(html, { sticky: true, direction: "top", opacity: 0.95 }).openTooltip();
      },
      mouseout: (e: L.LeafletMouseEvent) => {
        const lay = e.target as any;
        // lay.setStyle?.(styleFn(feature)); // reset style
        try {
          lay.closeTooltip?.();
          lay.unbindTooltip?.();
        } catch { }
      },
      click: (e: L.LeafletMouseEvent) => {
        const feat = feature as Feature<Geometry, any>;
        console.log("feature clicked", feature?.properties?.DISTRICT);
        e.originalEvent?.stopPropagation?.();
        const mg = feat.properties?.mgndata ?? null;
        setSelected({ feature: feat, mgndata: mg });

      }
    });
  }, [minVal, maxVal]);


  function MapSetup() {
    const map = useMap();
    mapRef.current = map;
    return null;
  }

  return (
    <>
      <div style={{ position: "absolute", top: 20, zIndex: 1200 ,            width:"100%"
}}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width:"100%"
          }}
        >
          <div></div>
          <div><h2> MGNREGA Maharashtra at a Glance</h2>
          <h4 style={{color:"#747574"}}>Click or hover on a district for more info</h4>
          </div>
          <div style={{ background: "#fff", padding: 8, borderRadius: 6, boxShadow: "0 6px 18px rgba(0,0,0,0.12)" }}>
            <label style={{ fontSize: 13, color: "#333", display: "block", marginBottom: 6 }}>Metric</label>
            <select
              value={metricKey}
              onChange={(e) => setMetricKey(e.target.value as keyof CacheRow)}
              style={{ padding: "6px 8px", fontSize: 14 }}
            >
              {METRICS.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

      </div>

      <MapContainer center={[19.5, 75.7]} zoom={6.5} style={{ height: "100vh", background: "#ffffff" }}>
        <MapSetup />
        <GeoJSON key={geoUpdateKey} data={geo as any} style={styleFn} onEachFeature={onEachFeature} />
      </MapContainer>
      {loading && (
        <div style={{ position: "fixed", left: 20, bottom: 20, zIndex: 1200, background: "#fff", padding: 8, borderRadius: 6 }}>
          Loading data...
        </div>
      )}
      {selected && (
        <OverlayModal onClose={() => setSelected(null)}>
          <DistrictModal
            name={selected.feature.properties.DISTRICT}
            districtCode={selected.feature.properties.district_code}
            initialData={selected.mgndata}
            onClose={() => setSelected(null)}
          />
        </OverlayModal>
      )}

    </>

  );
}
