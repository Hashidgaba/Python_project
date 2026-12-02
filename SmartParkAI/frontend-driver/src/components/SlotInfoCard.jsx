// ============================================================
// FILE: src/components/SlotInfoCard.jsx
// Slot par click ka card. Slot ki halat ke hisaab se button badalta hai:
//   Free            -> Reserve
//   Meri reservation -> Confirm arrival / Cancel (countdown ke saath)
//   Meri car parked -> Exit & pay (Step 4b me chalega)
//   Doosre ka slot  -> Not available
// ============================================================
import { X } from "lucide-react";
import { TYPE_LABEL } from "../services/parkingService.js";
import { RATE_PER_HOUR } from "../config.js";

// ===== SECTION: Helpers =====
function mmss(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
function clock(ts) {
  return new Date(ts).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

export default function SlotInfoCard({ cell, meters, now, onClose, onReserve, onArrive, onCancel, onExit }) {
  const { slot } = cell;
  const b = slot.booking; // sirf meri booking ke liye hota hai

  // ===== SECTION: Status text aur colour =====
  let statusText = "Free";
  let statusColor = "var(--status-free)";
  if (slot.status === "RESERVED") {
    statusText = slot.mine ? "Your reservation" : "Reserved";
    statusColor = "var(--status-reserved)";
  }
  if (slot.status === "OCCUPIED") {
    statusText = slot.mine ? "Your car" : "Occupied";
    statusColor = slot.mine ? "var(--status-mine)" : "var(--status-occupied)";
  }

  // ===== SECTION: Parking ka time aur andaza bill =====
  let parkedMinutes = 0;
  let estimate = 0;
  if (slot.mine && slot.status === "OCCUPIED" && b) {
    parkedMinutes = Math.max(1, Math.floor((now - b.parkedAt) / 60000));
    estimate = (parkedMinutes * RATE_PER_HOUR) / 60;
  }

  const timeLeft = slot.mine && slot.status === "RESERVED" && b ? b.expiresAt - now : 0;

  return (
    <div className="info-card">
      <div className="info-head">
        <h3>Slot {slot.number}</h3>
        <button className="icon-btn-sm" onClick={onClose} aria-label="Close">
          <X size={16} />
        </button>
      </div>

      {/* ===== SECTION: Details ===== */}
      <div className="info-row"><span>Status</span><b style={{ color: statusColor }}>{statusText}</b></div>
      <div className="info-row"><span>Type</span><b>{TYPE_LABEL[slot.type]}</b></div>
      {meters !== null && <div className="info-row"><span>From entrance</span><b>~{meters} m</b></div>}

      {slot.mine && b && <div className="info-row"><span>Car number</span><b>{b.carNumber}</b></div>}

      {slot.mine && slot.status === "RESERVED" && (
        <div className="info-row">
          <span>Time left</span>
          <b className={timeLeft < 20000 ? "countdown low" : "countdown"}>{mmss(timeLeft)}</b>
        </div>
      )}

      {slot.mine && slot.status === "OCCUPIED" && b && (
        <>
          <div className="info-row"><span>Parked since</span><b>{clock(b.parkedAt)}</b></div>
          <div className="info-row"><span>Parked for</span><b>{parkedMinutes} min</b></div>
          <div className="info-row"><span>Bill so far</span><b>Rs. {estimate.toFixed(2)}</b></div>
        </>
      )}

      {/* ===== SECTION: Buttons ===== */}
      {slot.status === "FREE" && (
        <button className="btn btn-primary btn-full" onClick={onReserve}>Reserve this slot</button>
      )}

      {slot.mine && slot.status === "RESERVED" && (
        <>
          <button className="btn btn-primary btn-full" onClick={onArrive}>Confirm arrival & park</button>
          <button className="btn btn-ghost btn-full" onClick={onCancel}>Cancel reservation</button>
        </>
      )}

           {slot.mine && slot.status === "OCCUPIED" && (
        <button className="btn btn-primary btn-full" onClick={onExit}>Exit & pay</button>
      )}

      {!slot.mine && slot.status !== "FREE" && (
        <button className="btn btn-primary btn-full" disabled>Not available</button>
      )}
    </div>
  );
}