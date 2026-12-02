// ============================================================
// FILE: src/pages/SystemSettings.jsx
// Global Parking Rules: Hourly Billing Rate & Auto-Expiration Timeout
// ============================================================
import { useState } from "react";
import { Save, Clock, Banknote, Info } from "lucide-react";
import {
  getSystemSettings,
  saveSystemSettings,
} from "../services/adminDataService.js";
import { validateSettingsForm } from "../utils/validators.js";
import { formatMoney } from "../utils/format.js";
import Toast from "../components/Toast.jsx";

export default function SystemSettings() {
  const initial = getSystemSettings();
  const [ratePerHour, setRatePerHour] = useState(initial.ratePerHour);
  const [timeoutMinutes, setTimeoutMinutes] = useState(initial.timeoutMinutes);
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState(null);

  function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validateSettingsForm({
      ratePerHour: Number(ratePerHour),
      timeoutMinutes: Number(timeoutMinutes),
    });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    saveSystemSettings({
      ratePerHour: Number(ratePerHour),
      timeoutMinutes: Number(timeoutMinutes),
    });

    setToast({
      type: "success",
      text: "System settings saved successfully.",
    });
  }

  const perMinutePreview = (Number(ratePerHour || 0) / 60).toFixed(2);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>System Settings</h1>
          <p>Configure global parking tariff and reservation auto-cancel timers</p>
        </div>
      </div>

      <div className="grid-2">
        <form className="card" onSubmit={handleSubmit} noValidate>
          <h2 style={{ fontSize: 19, marginBottom: 18 }}>Tariff & Timer Rules</h2>

          <div className="field">
            <label>
              <Banknote
                size={14}
                style={{ verticalAlign: "middle", marginRight: 6 }}
              />
              Standard Hourly Rate (PKR / hour)
            </label>
            <input
              type="number"
              className={`input ${errors.ratePerHour ? "input-error" : ""}`}
              value={ratePerHour}
              onChange={(e) => setRatePerHour(e.target.value)}
              min={10}
              max={5000}
            />
            {errors.ratePerHour ? (
              <div className="field-error">{errors.ratePerHour}</div>
            ) : (
              <div className="field-hint">
                Pro-rata billing rate: approx. Rs. {perMinutePreview} per minute
              </div>
            )}
          </div>

          <div className="field">
            <label>
              <Clock
                size={14}
                style={{ verticalAlign: "middle", marginRight: 6 }}
              />
              Reservation Auto-Expire Timeout (Minutes)
            </label>
            <input
              type="number"
              className={`input ${errors.timeoutMinutes ? "input-error" : ""}`}
              value={timeoutMinutes}
              onChange={(e) => setTimeoutMinutes(e.target.value)}
              min={1}
              max={60}
            />
            {errors.timeoutMinutes ? (
              <div className="field-error">{errors.timeoutMinutes}</div>
            ) : (
              <div className="field-hint">
                Unclaimed reservations automatically release back to FREE after{" "}
                {timeoutMinutes} min.
              </div>
            )}
          </div>

          <button className="btn btn-primary" style={{ marginTop: 8 }}>
            <Save size={16} /> Save System Settings
          </button>
        </form>

        {/* Live Policy Summary */}
        <div className="card" style={{ display: "grid", gap: 14, alignContent: "start" }}>
          <h2 style={{ fontSize: 19, display: "flex", alignItems: "center", gap: 8 }}>
            <Info size={19} color="var(--accent-cyan)" /> Active Policy Preview
          </h2>

          <div
            style={{
              padding: 14,
              borderRadius: "var(--radius-sm)",
              background: "var(--bg-input)",
              border: "1px solid var(--border)",
              display: "grid",
              gap: 10,
              fontSize: 14,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--text-muted)" }}>15-Min Stay Estimate</span>
              <b>{formatMoney((Number(ratePerHour || 0) * 15) / 60)}</b>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--text-muted)" }}>1-Hour Stay Estimate</span>
              <b>{formatMoney(Number(ratePerHour || 0))}</b>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--text-muted)" }}>Hold Window</span>
              <b style={{ color: "var(--status-reserved)" }}>
                {timeoutMinutes || 1} Minute(s)
              </b>
            </div>
          </div>

          <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.5 }}>
            Note: In Step 9, these settings will sync directly with the Django REST
            API so all driver terminals immediately enforce the updated rate and
            timeout.
          </p>
        </div>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}