// ============================================================
// FILE: src/components/ReserveModal.jsx
// Reserve karte waqt popup: car number (live validation) + vehicle type
// ============================================================
import { useState } from "react";
import { X } from "lucide-react";
import { VEHICLE_TYPES } from "./FlowBar.jsx";
import { validateCarNumber, normalizeCarNumber } from "../utils/validators.js";
import { canUseSlot, TYPE_LABEL } from "../services/parkingService.js";
import { RESERVATION_TIMEOUT_MIN } from "../config.js";

export default function ReserveModal({ cell, defaultVehicleType, onClose, onConfirm }) {
  const { slot } = cell;
  const [carNumber, setCarNumber] = useState("");
  const [vehicleType, setVehicleType] = useState(defaultVehicleType);
  const [formError, setFormError] = useState("");

  // ===== SECTION: Live validation =====
  const typed = carNumber.length > 0;
  const carError = typed ? validateCarNumber(carNumber) : "";
  const carOk = typed && !carError;
  const typeOk = canUseSlot(vehicleType, slot.type);

  // ===== SECTION: Typing (sirf letters, numbers, dash) =====
  function handleChange(e) {
    setCarNumber(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 9));
    setFormError("");
  }

  // ===== SECTION: Submit =====
  function handleSubmit(e) {
    e.preventDefault();
    if (!typed) return setFormError("Car number is required");
    if (carError) return setFormError(carError);
    if (!typeOk) return setFormError(`Only ${TYPE_LABEL[slot.type]} vehicles can use this slot.`);

    try {
      onConfirm(normalizeCarNumber(carNumber), vehicleType);
    } catch (err) {
      setFormError(err.message);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit} noValidate>
        {/* ===== SECTION: Heading ===== */}
        <div className="modal-head">
          <h2>Reserve Slot {slot.number}</h2>
          <button type="button" className="icon-btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <p className="modal-sub">
          {TYPE_LABEL[slot.type]} slot. It is held for {RESERVATION_TIMEOUT_MIN} minute, park before time runs out.
        </p>

        {formError && <div className="banner banner-error">{formError}</div>}

        {/* ===== SECTION: Car number ===== */}
        <div className="field">
          <label>Car number</label>
          <input
            className={`input ${carError ? "input-error" : carOk ? "input-ok" : ""}`}
            value={carNumber}
            onChange={handleChange}
            placeholder="e.g. ABC-123"
            autoFocus
          />
          {carError && <div className="field-error">{carError}</div>}
          {carOk && <div className="field-ok">✓ Valid car number</div>}
        </div>

        {/* ===== SECTION: Vehicle type ===== */}
        <div className="field">
          <label>Vehicle type</label>
          <div className="seg">
            {VEHICLE_TYPES.map((v) => (
              <button
                type="button"
                key={v.value}
                className={vehicleType === v.value ? "on" : ""}
                onClick={() => { setVehicleType(v.value); setFormError(""); }}
              >
                {v.label}
              </button>
            ))}
          </div>
          {!typeOk && (
            <div className="field-error">
              This is a {TYPE_LABEL[slot.type]} slot. Only {TYPE_LABEL[slot.type]} vehicles can use it.
            </div>
          )}
        </div>

        {/* ===== SECTION: Buttons ===== */}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!carOk || !typeOk}>Confirm reservation</button>
        </div>
      </form>
    </div>
  );
}