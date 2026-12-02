// ============================================================
// FILE: src/pages/Dashboard.jsx
// Driver home: summary cards + 5 parking areas
// ============================================================
import { useMemo } from "react";
import { Car, Clock3, Ban, MapPin } from "lucide-react";
import { AREAS } from "../data/mockAreas.js";
import { getAreaStats } from "../services/parkingService.js";
import AreaCard from "../components/AreaCard.jsx";

export default function Dashboard() {
  // ===== SECTION: Stats calculate karna =====
  const areaStats = useMemo(
    () => AREAS.map((area) => ({ area, stats: getAreaStats(area) })),
    []
  );
  const totals = areaStats.reduce(
    (sum, { stats }) => ({
      free: sum.free + stats.free,
      reserved: sum.reserved + stats.reserved,
      occupied: sum.occupied + stats.occupied,
    }),
    { free: 0, reserved: 0, occupied: 0 }
  );

  // ===== SECTION: Summary cards ki list =====
  const summary = [
    { label: "Free slots", value: totals.free, icon: Car, tone: "var(--status-free)" },
    { label: "Reserved", value: totals.reserved, icon: Clock3, tone: "var(--status-reserved)" },
    { label: "Occupied", value: totals.occupied, icon: Ban, tone: "var(--status-occupied)" },
    { label: "Parking areas", value: AREAS.length, icon: MapPin, tone: "var(--accent-cyan)" },
  ];

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long", day: "numeric", month: "long",
  });

  return (
    <div>
      {/* ===== SECTION: Page heading ===== */}
      <div className="page-head">
        <h1>Welcome, Driver</h1>
        <p>{today}</p>
      </div>

      {/* ===== SECTION: Summary cards ===== */}
      <div className="stat-grid">
        {summary.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card stat-card" style={{ "--tone": s.tone }}>
              <div className="stat-icon"><Icon size={22} /></div>
              <div>
                <div className="stat-value">{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ===== SECTION: Parking areas ===== */}
      <h2 className="section-title">Parking areas</h2>
      <div className="area-grid">
        {areaStats.map(({ area, stats }) => (
          <AreaCard key={area.id} area={area} stats={stats} />
        ))}
      </div>
    </div>
  );
}