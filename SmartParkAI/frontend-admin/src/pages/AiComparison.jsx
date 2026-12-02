// ============================================================
// FILE: src/pages/AiComparison.jsx
// AI Algorithm Benchmark: A* Search vs Dijkstra vs BFS
// ============================================================
import { useMemo, useState } from "react";
import { Cpu, Zap, CheckCircle2, AlertTriangle } from "lucide-react";
import { getAdminAreas, TYPE_LABEL } from "../services/adminDataService.js";
import { comparePathfindingAlgorithms } from "../utils/aiBenchmark.js";

export default function AiComparison() {
  const areas = useMemo(() => getAdminAreas(), []);
  const [selectedAreaId, setSelectedAreaId] = useState(areas[0]?.id || "");
  const [vehicleType, setVehicleType] = useState("CAR");

  const activeArea = areas.find((a) => a.id === selectedAreaId) || areas[0];

  const benchmark = useMemo(() => {
    if (!activeArea) return { error: "No parking areas configured." };
    return comparePathfindingAlgorithms(activeArea.slots, vehicleType);
  }, [activeArea, vehicleType]);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>AI Search Algorithm Comparison</h1>
          <p>
            Live benchmark comparing <b>A* Search</b> against <b>Dijkstra</b> and{" "}
            <b>BFS</b> on the 2D parking grid
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <div>
            <label
              style={{
                display: "block",
                fontSize: 12,
                color: "var(--text-muted)",
                marginBottom: 6,
              }}
            >
              Select Parking Area
            </label>
            <select
              className="input"
              value={selectedAreaId}
              onChange={(e) => setSelectedAreaId(e.target.value)}
            >
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.stats.free} free / {a.totalSlots} total)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              style={{
                display: "block",
                fontSize: 12,
                color: "var(--text-muted)",
                marginBottom: 6,
              }}
            >
              Vehicle Category Constraint
            </label>
            <select
              className="input"
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value)}
            >
              <option value="CAR">Car</option>
              <option value="BIKE">Bike</option>
              <option value="EV">EV (Electric Vehicle)</option>
              <option value="DISABLED">Special Needs</option>
            </select>
          </div>
        </div>
      </div>

      {benchmark.error ? (
        <div className="banner banner-error">
          <AlertTriangle
            size={16}
            style={{ verticalAlign: "middle", marginRight: 8 }}
          />
          {benchmark.error}
        </div>
      ) : (
        <>
          {/* Efficiency Summary Banner */}
          <div
            className="card"
            style={{
              marginBottom: 20,
              borderColor: "rgba(34, 229, 138, 0.4)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Zap size={24} color="var(--accent-green)" />
              <div>
                <h3 style={{ fontSize: 16 }}>
                  A* Search explored{" "}
                  <b style={{ color: "var(--accent-green)" }}>
                    {benchmark.efficiencyGain}% fewer grid cells
                  </b>{" "}
                  than uninformed Dijkstra
                </h3>
                <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
                  Matched Slot Category: <b>{TYPE_LABEL[benchmark.matchedType]}</b>{" "}
                  ({benchmark.freeCandidates} free candidate slot(s) evaluated)
                  {benchmark.fellBack &&
                    " — Fell back to general CAR slot due to zero specialized slots free."}
                </p>
              </div>
            </div>
          </div>

          {/* Side-by-side Algorithm Cards */}
          <div className="stat-grid" style={{ marginBottom: 22 }}>
            {benchmark.results.map((res) => {
              const isAstar = res.algorithm === "ASTAR";
              return (
                <div
                  key={res.algorithm}
                  className="card"
                  style={{
                    borderColor: isAstar
                      ? "var(--accent-cyan)"
                      : "var(--border)",
                    boxShadow: isAstar ? "var(--shadow-glow)" : "none",
                    display: "grid",
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        fontWeight: 700,
                        fontSize: 16,
                      }}
                    >
                      <Cpu
                        size={18}
                        color={
                          isAstar ? "var(--accent-cyan)" : "var(--text-muted)"
                        }
                      />
                      {res.label}
                    </span>
                    <span
                      className={`badge ${
                        isAstar ? "badge-green" : "badge-orange"
                      }`}
                    >
                      {res.badge}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gap: 8,
                      fontSize: 14,
                      paddingTop: 6,
                      borderTop: "1px solid var(--border)",
                    }}
                  >
                    <div
                      style={{ display: "flex", justifyContent: "space-between" }}
                    >
                      <span style={{ color: "var(--text-muted)" }}>
                        Selected Slot
                      </span>
                      <b>
                        Slot #{res.slotNumber} ({res.slotType})
                      </b>
                    </div>
                    <div
                      style={{ display: "flex", justifyContent: "space-between" }}
                    >
                      <span style={{ color: "var(--text-muted)" }}>
                        Path Distance
                      </span>
                      <b>
                        {res.meters} m ({res.steps} steps)
                      </b>
                    </div>
                    <div
                      style={{ display: "flex", justifyContent: "space-between" }}
                    >
                      <span style={{ color: "var(--text-muted)" }}>
                        Cells Explored
                      </span>
                      <b
                        style={{
                          color: isAstar
                            ? "var(--accent-green)"
                            : "var(--status-reserved)",
                        }}
                      >
                        {res.expandedCells} cells
                      </b>
                    </div>
                    <div
                      style={{ display: "flex", justifyContent: "space-between" }}
                    >
                      <span style={{ color: "var(--text-muted)" }}>
                        Execution Time
                      </span>
                      <b>{res.timeMs} ms</b>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Viva Explanation Box */}
          <div className="card">
            <h3
              style={{
                fontSize: 16,
                marginBottom: 8,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <CheckCircle2 size={18} color="var(--accent-cyan)" /> Why SmartPark AI
              uses A* Search
            </h3>
            <p style={{ fontSize: 14, color: "var(--text-muted)", lineHeight: 1.6 }}>
              All three algorithms guarantee the shortest valid path along driving
              lanes, but <b>Dijkstra</b> and <b>BFS</b> expand blindly in all
              directions. <b>A* Search</b> uses the Manhattan distance heuristic{" "}
              <code>f(n) = g(n) + h(n)</code> to steer directly toward the nearest
              compatible free slot, cutting search overhead significantly.
            </p>
          </div>
        </>
      )}
    </div>
  );
}