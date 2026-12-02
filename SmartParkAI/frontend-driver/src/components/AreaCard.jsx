// ============================================================
// FILE: src/components/AreaCard.jsx
// Dashboard par ek parking area ka card
// ============================================================
import { MapPin } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useArea } from "../context/AreaContext.jsx";

export default function AreaCard({ area, stats }) {
  const navigate = useNavigate();
  const { setSelectedAreaId } = useArea();

  const total = area.totalSlots;
  const pct = (n) => (n / total) * 100;
  const fullPercent = Math.round(((stats.occupied + stats.reserved) / total) * 100);

  // ===== SECTION: View Slots click =====
  function handleView() {
    setSelectedAreaId(area.id);
    navigate("/parking");
  }

  return (
    <div className="card area-card">
      {/* ===== SECTION: Title ===== */}
      <div className="area-top">
        <div className="area-icon"><MapPin size={20} /></div>
        <div>
          <h3>{area.name}</h3>
          <p>{total} total slots</p>
        </div>
        {stats.free === 0 && <span className="badge-full">Full</span>}
      </div>

      {/* ===== SECTION: Occupancy bar ===== */}
      <div className="bar">
        <div style={{ width: `${pct(stats.occupied)}%`, background: "var(--status-occupied)" }} />
        <div style={{ width: `${pct(stats.reserved)}%`, background: "var(--status-reserved)" }} />
        <div style={{ width: `${pct(stats.free)}%`, background: "var(--status-free)" }} />
      </div>
      <div className="bar-caption">{fullPercent}% full</div>

      {/* ===== SECTION: Counts ===== */}
      <div className="area-counts">
        <span><i style={{ background: "var(--status-free)" }} /> {stats.free} Free</span>
        <span><i style={{ background: "var(--status-reserved)" }} /> {stats.reserved} Reserved</span>
        <span><i style={{ background: "var(--status-occupied)" }} /> {stats.occupied} Occupied</span>
      </div>

      {/* ===== SECTION: Button ===== */}
      <button className="btn btn-primary btn-full" onClick={handleView}>
        View Slots
      </button>
    </div>
  );
}