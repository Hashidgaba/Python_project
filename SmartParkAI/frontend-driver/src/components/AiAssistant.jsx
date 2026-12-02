// ============================================================
// FILE: src/components/AiAssistant.jsx
// "Smart AI Assistant" box (grid ke upar, neeche-left):
//   1. Predictive availability (ML prediction, abhi mock)
//   2. Predicted rush peaks (ML prediction, abhi mock)
//   3. AI Suggested Slot (A* search, asli algorithm)
// ============================================================
import { BrainCircuit, CheckCircle2, AlertTriangle, Route } from "lucide-react";

export default function AiAssistant({
  forecast, suggestion, vehicleType, showPath, onTogglePath, onSelectSuggested,
}) {
  return (
    <div className="ai-box">
      {/* ===== SECTION: Title ===== */}
      <div className="ai-title">
        <BrainCircuit size={18} />
        <span>Smart AI Assistant</span>
      </div>

      {/* ===== SECTION: Predictive availability ===== */}
      <div className="ai-row">
        <span>Predictive Availability (next hour)</span>
        <b className="ai-green">{forecast.availability}%</b>
      </div>
      <div className="ai-progress">
        <div style={{ width: `${forecast.availability}%` }} />
      </div>

      {/* ===== SECTION: Predicted rush peaks ===== */}
      <div className="ai-label">Predicted Rush Peaks</div>
      <div className="ai-peaks">
        {forecast.peaks.map((p) => (
          <div key={p.label} className={`ai-peak ${p.level === "High" ? "high" : ""}`}>
            <b>{p.pct}%</b> {p.level}
            <small>{p.label}</small>
          </div>
        ))}
      </div>

      {/* ===== SECTION: AI Suggested Slot (A*) ===== */}
      <div className="ai-label">AI Suggested Slot (A*)</div>
      {suggestion ? (
        <div className="ai-suggest">
          <div className="ai-suggest-main">
            <CheckCircle2 size={20} />
            <div>
              <div>
                Slot {suggestion.slot.number} ({suggestion.slotType})
              </div>
              <small>
                ~{suggestion.meters} m from entrance. A* explored {suggestion.expanded} cells.
              </small>
            </div>
          </div>
          {suggestion.fellBack && (
            <div className="ai-note">
              No free {vehicleType === "DISABLED" ? "special needs" : vehicleType} slot, so a normal car slot is suggested.
            </div>
          )}
          <div className="ai-actions">
            <button className="ai-btn" onClick={onTogglePath}>
              <Route size={14} /> {showPath ? "Hide route" : "Show route"}
            </button>
            <button className="ai-btn ai-btn-main" onClick={onSelectSuggested}>
              Select slot
            </button>
          </div>
        </div>
      ) : (
        <div className="ai-suggest ai-none">
          <AlertTriangle size={18} /> No compatible free slot in this area. Try another area.
        </div>
      )}
    </div>
  );
}