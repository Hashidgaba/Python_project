// ============================================================
// FILE: src/pages/RevenueReports.jsx
// Filterable Revenue Reports (Area, CNIC, Date Range) + ML Retrain Control
// ============================================================
import { useMemo, useState } from "react";
import { BrainCircuit, RefreshCw, Search, RotateCcw } from "lucide-react";
import {
  getAdminAreas,
  getAllTransactions,
  getMlModelStatus,
  retrainOccupancyModel,
  TYPE_LABEL,
} from "../services/adminDataService.js";
import {
  formatMoney,
  formatDateTime,
  formatDuration,
  maskCnic,
} from "../utils/format.js";
import Toast from "../components/Toast.jsx";

export default function RevenueReports() {
  const areas = useMemo(() => getAdminAreas(), []);
  const transactions = useMemo(() => getAllTransactions(), []);

  const [areaFilter, setAreaFilter] = useState("ALL");
  const [cnicFilter, setCnicFilter] = useState("");
  const [rangeFilter, setRangeFilter] = useState("ALL");

  const [mlMeta, setMlMeta] = useState(() => getMlModelStatus());
  const [retraining, setRetraining] = useState(false);
  const [toast, setToast] = useState(null);

  // Filter logic
  const filtered = useMemo(() => {
    const now = Date.now();
    const cleanCnic = cnicFilter.replace(/\D/g, "");

    return transactions.filter((t) => {
      if (areaFilter !== "ALL" && t.areaId !== areaFilter) return false;
      if (cleanCnic && !String(t.cnic || "").includes(cleanCnic)) return false;

      if (rangeFilter === "24H" && now - (t.paidAt || 0) > 1000 * 60 * 60 * 24) {
        return false;
      }
      if (rangeFilter === "7D" && now - (t.paidAt || 0) > 1000 * 60 * 60 * 24 * 7) {
        return false;
      }
      return true;
    });
  }, [transactions, areaFilter, cnicFilter, rangeFilter]);

  const filteredRevenue = filtered.reduce(
    (sum, t) => sum + Number(t.amount || 0),
    0
  );

  async function handleRetrain() {
    if (retraining) return;
    try {
      setRetraining(true);
      const updated = await retrainOccupancyModel();
      setMlMeta(updated);
      setToast({
        type: "success",
        text: `ML Occupancy Model retrained! New accuracy: ${updated.accuracy}%`,
      });
    } catch {
      setToast({ type: "error", text: "Failed to retrain ML model." });
    } finally {
      setRetraining(false);
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Revenue Reports & ML Control</h1>
          <p>Audit parking transactions by area, driver CNIC, or date window</p>
        </div>
      </div>

      {/* ML Occupancy Prediction Model Card */}
      <div
        className="card"
        style={{
          marginBottom: 22,
          borderColor: "rgba(34, 211, 238, 0.35)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <div
            className="stat-icon"
            style={{ "--tone": "var(--accent-cyan)" }}
          >
            <BrainCircuit size={24} />
          </div>
          <div>
            <h3 style={{ fontSize: 17 }}>
              Occupancy Forecasting Model ({mlMeta.algorithm})
            </h3>
            <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 4 }}>
              Validation Accuracy:{" "}
              <b style={{ color: "var(--accent-green)" }}>{mlMeta.accuracy}%</b> •
              Dataset: <b>{mlMeta.trainedSamples} records</b> • Last Trained:{" "}
              {formatDateTime(mlMeta.lastTrainedAt)}
            </p>
          </div>
        </div>

        <button
          className="btn btn-primary"
          onClick={handleRetrain}
          disabled={retraining}
        >
          <RefreshCw size={16} />
          {retraining ? "Retraining Model..." : "Retrain Occupancy ML Model"}
        </button>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ marginBottom: 18 }}>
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
              Filter by Parking Area
            </label>
            <select
              className="input"
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
            >
              <option value="ALL">All Parking Areas</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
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
              Search Driver CNIC
            </label>
            <div className="input-wrap">
              <input
                className="input"
                value={cnicFilter}
                onChange={(e) =>
                  setCnicFilter(e.target.value.replace(/\D/g, "").slice(0, 13))
                }
                placeholder="e.g. 42101 or last 4 digits"
              />
              <Search
                size={16}
                style={{
                  position: "absolute",
                  right: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--text-muted)",
                }}
              />
            </div>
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
              Date Range
            </label>
            <select
              className="input"
              value={rangeFilter}
              onChange={(e) => setRangeFilter(e.target.value)}
            >
              <option value="ALL">All Time</option>
              <option value="24H">Last 24 Hours</option>
              <option value="7D">Last 7 Days</option>
            </select>
          </div>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setAreaFilter("ALL");
              setCnicFilter("");
              setRangeFilter("ALL");
            }}
          >
            <RotateCcw size={15} /> Reset Filters
          </button>
        </div>
      </div>

      {/* Filtered Summary Strip */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
          fontSize: 14,
        }}
      >
        <span style={{ color: "var(--text-muted)" }}>
          Showing <b>{filtered.length}</b> transaction(s)
        </span>
        <span>
          Filtered Revenue Total:{" "}
          <b style={{ color: "var(--accent-green)", fontSize: 17 }}>
            {formatMoney(filteredRevenue)}
          </b>
        </span>
      </div>

      {/* Transactions Table */}
      <div className="card table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Txn ID</th>
              <th>Driver CNIC</th>
              <th>Area</th>
              <th>Slot / Vehicle</th>
              <th>Duration</th>
              <th>Method</th>
              <th>Paid At</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  style={{ textAlign: "center", color: "var(--text-muted)" }}
                >
                  No transactions match the selected filters.
                </td>
              </tr>
            ) : (
              filtered.map((t) => (
                <tr key={t.txnId}>
                  <td style={{ fontWeight: 600 }}>{t.txnId}</td>
                  <td>{maskCnic(t.cnic)}</td>
                  <td>{t.areaName}</td>
                  <td>
                    SL #{t.slotNumber} • {t.carNumber}{" "}
                    <span className="badge badge-cyan">
                      {TYPE_LABEL[t.vehicleType] || t.vehicleType}
                    </span>
                  </td>
                  <td>{formatDuration(t.minutes)}</td>
                  <td>{t.method}</td>
                  <td>{formatDateTime(t.paidAt)}</td>
                  <td style={{ color: "var(--accent-green)", fontWeight: 700 }}>
                    {formatMoney(t.amount)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}