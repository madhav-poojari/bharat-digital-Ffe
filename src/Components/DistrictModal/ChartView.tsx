// components/DistrictModal/ChartView.tsx
import { useEffect, useState } from "react";
// import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

type Props = { districtCode?: string; view: "12m" | "5y" | "current" };

export default function ChartView({ districtCode, view }: Props) {
  const [data, setData] = useState<any[]>([]);
  useEffect(() => {
    if (!districtCode) return;
    // build query params depending on view
    const params = new URLSearchParams();
    if (view === "12m") params.set("type", "month"); // backend should support month range
    if (view === "5y") { params.set("type", "year"); params.set("startyear", String(new Date().getFullYear()-5)); params.set("endyear", String(new Date().getFullYear())); }
    fetch(`${import.meta.env.VITE_API_BASE}/district/${districtCode}?${params.toString()}`)
      .then(r => r.json())
      .then(j => setData(j?.data ?? []))
      .catch(() => setData([]));
  }, [districtCode, view]);

  if (!data.length) return <div style={{height:240,display:'flex',alignItems:'center',justifyContent:'center'}}>No data</div>;

  return (
    <div style={{ height: 240 }}>
      {/* <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <XAxis dataKey={view === "12m" ? "month" : "fin_year"} />
          <YAxis />
          <Tooltip />
          <Line type="monotone" dataKey="total_households_worked" stroke="#1976d2" />
          <Line type="monotone" dataKey="approved_labour_budget" stroke="#e53935" />
        </LineChart>
      </ResponsiveContainer> */}
    </div>
  );
}
