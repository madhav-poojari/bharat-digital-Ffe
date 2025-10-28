// src/components/DistrictModal/ChartView.tsx
import { useEffect, useMemo, useState } from "react";
import useFetchData from "../hooks/useFetchData";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid,
} from "recharts";

type View = "12m" | "5y";

const MONTH_ORDER = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function sortMonthRows(a: any, b: any) {
  // expects a.month like "Jan" and a.fin_year like "2024-2025" OR a.date-like label
  const ay = a.fin_year ?? "";
  const by = b.fin_year ?? "";
  if (ay !== by) return ay < by ? -1 : 1;
  const iA = MONTH_ORDER.indexOf(a.month);
  const iB = MONTH_ORDER.indexOf(b.month);
  return iA - iB;
}
const metrics = [
    { key: "approved_labour_budget", label: "Approved Labour Budget" },
    { key: "persondays_central_liability", label: "Persondays (Central Liability)" },
    { key: "total_households_worked", label: "Total Households Worked" },
    { key: "total_jobcards_issued", label: "Total Jobcards Issued" },
  ];

export default function ChartView({ districtCode, view }: { districtCode?: string; view: View }) {
  const { fetchJson } = useFetchData();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [metric, setMetric] = useState(metrics[0].key);

  // compute start/end years
  const now = new Date();
  const thisYear = now.getFullYear();
  const startYear12m = thisYear - 1; // fetch last 2 years of months, we'll slice to last 12 months
  const endYear12m = thisYear;
  const startYear5y = thisYear - 5;
  const endYear5y = thisYear;

  useEffect(() => {
    console.log(chartData)
    console.log(districtCode)
    if (!districtCode) return;
    setLoading(true);
    const params = view === "12m"
    ? { type: "month", startyear: startYear12m, endyear: endYear12m }
    : { type: "year", startyear: startYear5y, endyear: endYear5y };

    (async () => {
      try {
        const json = await fetchJson(`/district/${districtCode}`, params);
        const data = json?.data ?? [];
        setRows(data);
      } catch (err) {
        console.error(err);
        setRows([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [districtCode, view]);

  // produce chart data
  const chartData = useMemo(() => {
    if (view === "12m") {
      // sort and pick last 12 entries (by fin_year+month ordering)
      const copy = (rows || []).slice().sort(sortMonthRows);
      const last12 = copy.slice(-12);
      return last12.map((r: any) => ({
        label: `${r.month ?? ""}`,
        total_households_worked: Number(r.total_households_worked ?? 0),
        approved_labour_budget: Number(r.approved_labour_budget ?? 0),
        persondays_central_liability: Number(r.persondays_central_liability ?? 0),
        total_jobcards_issued: Number(r.total_jobcards_issued ?? 0),

      }));
    } else {
      // years: use fin_year field as label, sort ascending
      const byYear = (rows || []).slice().sort((a: any,b:any)=>(a.fin_year<b.fin_year?-1:1));
      return byYear.map((r: any) => ({
        label: String(r.fin_year.slice(0,4)??""),
        total_households_worked: Number(r.total_households_worked ?? 0),
        approved_labour_budget: Number(r.approved_labour_budget ?? 0),
        persondays_central_liability: Number(r.persondays_central_liability ?? 0),
        total_jobcards_issued: Number(r.total_jobcards_issued ?? 0),
      }));
    }
  }, [rows, view]);

  if (loading) return <div style={{ height: 240, display: "flex", alignItems: "center", justifyContent: "center" }}>Loading…</div>;
  if (!chartData.length) return <div style={{ height: 240, display: "flex", alignItems: "center", justifyContent: "center" }}>No data</div>;

  return (
    <div className="space-y-3">
    <select
      className="border rounded p-2 w-full"
      value={metric}
      onChange={(e) => setMetric(e.target.value)}
    >
      {metrics.map((m) => (
        <option key={m.key} value={m.key}>
          {m.label}
        </option>
      ))}
    </select>

    <div className="relative bg-white w-[520px] max-w-[95%] min-h-[300px]">
      <ResponsiveContainer width="100%" height={300}>
        <LineChart
          data={chartData}
          margin={{ top: 20, right: 30, left: 70, bottom: 20 }}
        >
          <XAxis dataKey="label" />
          <YAxis />
          <Tooltip />
          <Line
            type="monotone"
            dataKey={metric}
            stroke="#1976d2"
            strokeWidth={2}
            dot={true}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  </div>
  );
}

