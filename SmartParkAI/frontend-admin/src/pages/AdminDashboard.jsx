// ============================================================
// FILE: src/pages/AdminDashboard.jsx
// Admin Overview: Summary KPIs + Live Parking Area Status Bars
// ============================================================
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  MapPin,
  Wallet,
  Activity,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { getAdminOverview } from "../services/adminDataService.js";
import { formatMoney } from "../utils/format.js";

export default function AdminDashboard() {
  const [overview, setOverview] = useState(() => getAdminOverview());

  // Auto-refresh every 5 seconds taake driver app ki bookings live reflect hon
  useEffect(() => {
    const timer = setInterval(() => {
      setOverview(getAdminOverview());
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const kpis = [
    {
      label: "Total Registered Drivers",
      value: overview.totalDrivers,
      icon: Users,
      tone: "var(--accent-cyan)",
    },
    {
      label: "Parking Areas",
      value: overview.totalAreas,
      icon: MapPin,
      tone: "var(--accent-purple)",
    },
    {
      label: "Grand Total Revenue",
      value: formatMoney(overview.totalRevenue),
      icon: Wallet,
      tone: "var(--accent-green)",
    },
    {
      label: "Active Bookings",
      value: `${overview.activeBookings} / ${overview.totalSlots}`,
      icon: Activity,
      tone: "var(--status-reserved)",
    },
  ];

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Real-time system health, occupancy & revenue overview</p>
        </div>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => setOverview(getAdminOverview())}
        >
          <RefreshCw size={15} /> Refresh Data
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="stat-grid">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="card stat-card"
              style={{ "--tone": item.tone }}
            >
              <div className="stat-icon">
                <Icon size={22} />
              </div>
              <div>
                <div className="stat-value">{item.value}</div>
                <div className="stat-label">{item.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Area Occupancy Breakdown */}
      <div className="page-head" style={{ marginTop: 32, marginBottom: 14 }}>
        <h2 style={{ fontSize: 19 }}>Live Area Occupancy</h2>
        <Link to="/areas" className="btn btn-ghost btn-sm">
          Manage Areas & Slots <ArrowRight size={15} />
        </Link>
      </div>

      <div className="area-grid">
        {overview.areas.map((area) => {
          const total = area.totalSlots || 1;
          const pct = (n) => (n / total) * 100;
          const fullPct = Math.round(
            ((area.stats.occupied + area.stats.reserved) / total) * 100
          );

          return (
            <div key={area.id} className="card area-card">
              <div className="area-top">
                <div className="area-icon">
                  <MapPin size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: 16 }}>{area.name}</h3>
                  <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
                    {area.totalSlots} total slots • {fullPct}% utilized
                  </p>
                </div>
              </div>

              <div className="bar">
                <div
                  style={{
                    width: `${pct(area.stats.occupied)}%`,
                    background: "var(--status-occupied)",
                  }}
                />
                <div
                  style={{
                    width: `${pct(area.stats.reserved)}%`,
                    background: "var(--status-reserved)",
                  }}
                />
                <div
                  style={{
                    width: `${pct(area.stats.free)}%`,
                    background: "var(--status-free)",
                  }}
                />
              </div>

              <div className="area-counts">
                <span>
                  <i style={{ background: "var(--status-free)" }} />
                  {area.stats.free} Free
                </span>
                <span>
                  <i style={{ background: "var(--status-reserved)" }} />
                  {area.stats.reserved} Reserved
                </span>
                <span>
                  <i style={{ background: "var(--status-occupied)" }} />
                  {area.stats.occupied} Occupied
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}