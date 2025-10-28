// components/DistrictModal/DistrictModal.tsx
import React, { useState } from "react";

type Props = {
  name: string;
  initialData?: any;
  onClose: () => void;
};

export default function DistrictModal({ name, initialData, onClose }: Props) {
    const [view, setView] = useState<"current"|"12m"|"5y">("current");
  return (
    <div>
      <button style={{ float: "right" }} onClick={onClose}>✕</button>
      <h3 style={{ marginTop: 0 }}>{name}</h3>

      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <button onClick={() => setView("current")} style={{ fontWeight: view === "current" ? "700" : "400" }}>Current Year</button>
        <button onClick={() => setView("12m")} style={{ fontWeight: view === "12m" ? "700" : "400" }}>Last 12 Months</button>
        <button onClick={() => setView("5y")} style={{ fontWeight: view === "5y" ? "700" : "400" }}>Last 5 Years</button>
      </div>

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
        <div>
          {/* placeholder for ChartView which calls API for 12m/5y */}
          <div style={{ height: 220, display: "flex", alignItems: "center", justifyContent: "center" }}>
            Chart (calls API for {view})
          </div>
        </div>
      )}
    </div>
  );
}
