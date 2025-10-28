// components/OverlayModal.tsx
import React from "react";

type Props = {
  onClose: () => void;
  children: React.ReactNode;
  zIndex?: number;
};

export default function OverlayModal({ onClose, children, zIndex = 6000 }: Props) {
  return (
    <div
      onClick={onClose} // clicking overlay closes modal
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.35)",
        zIndex,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()} // IMPORTANT: prevent overlay click from closing when inside modal clicked
        style={{
          width: 520,
          maxWidth: "95%",
          background: "#fff",
          borderRadius: 8,
          padding: 16,
          boxShadow: "0 10px 40px rgba(0,0,0,0.25)",
        }}
      >
        {children}
      </div>
    </div>
  );
}
