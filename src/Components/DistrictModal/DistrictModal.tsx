// src/components/DistrictModal/DistrictModal.tsx
import { useState } from "react";
import ChartView from "./ChartView";

type Props = {
  name: string;
  districtCode?: string;
  initialData?: any;
  onClose: () => void;
};

export default function DistrictModal({ name, districtCode, initialData, onClose }: Props) {
  const [view, setView] = useState<"current" | "12m" | "5y">("current");

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 style={{ margin: 0 }}>{name}</h3>
        <button onClick={onClose}>✕</button>
      </div>

      <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
        <button onClick={() => setView("current")} style={{ fontWeight: view === "current" ? 700 : 400 }}>Current Year</button>
        <button onClick={() => setView("12m")} style={{ fontWeight: view === "12m" ? 700 : 400 }}>Last 12 months</button>
        <button onClick={() => setView("5y")} style={{ fontWeight: view === "5y" ? 700 : 400 }}>Last 5 years</button>
      </div>

      <div style={{ marginTop: 12, width: 500, height:350 }}>
        {view === "current" ? (
          <div>
            <div><strong>Fin Year:</strong> {initialData?.fin_year ?? ""}</div>
            <div><strong>District Code:</strong> {initialData?.district_code ?? ""}</div>
            <div><strong>Approved Labour Budget:</strong> {initialData?.approved_labour_budget ?? ""}</div>
            <div><strong>Persondays (Central Liability):</strong> {initialData?.persondays_central_liability ?? ""}</div>
            <div><strong>Total Households Worked:</strong> {initialData?.total_households_worked ?? ""}</div>
            <div><strong>Total Jobcards Issued:</strong> {initialData?.total_jobcards_issued ?? ""}</div>
          </div>
        ) : (
          <ChartView districtCode={districtCode} view={view} />
        )}
      </div>
    </div>
  );
}
