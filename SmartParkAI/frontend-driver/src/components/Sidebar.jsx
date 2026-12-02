// ============================================================
// FILE: src/components/Sidebar.jsx
// Left sidebar: logo, driver info, navigation, logout
// Naya menu item add karna ho to NAV_ITEMS me ek line add karo.
// ============================================================
import { NavLink, useNavigate } from "react-router-dom";
import {
  Car, LayoutDashboard, Box, History as HistoryIcon, LogOut, ShieldCheck, User,
} from "lucide-react";
import { logout } from "../services/authService.js";
import { maskCnic } from "../utils/format.js";

// ===== SECTION: Menu items =====
const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/parking", label: "3D Parking", icon: Box },
  { to: "/history", label: "Parking History", icon: HistoryIcon },
];

export default function Sidebar({ driver }) {
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <aside className="sidebar">
      {/* ===== SECTION: Logo ===== */}
      <div className="sb-logo">
        <Car size={28} />
        <span className="sb-text">SmartPark <b>AI</b></span>
      </div>

      {/* ===== SECTION: Driver card ===== */}
      <div className="sb-driver">
        <div className="sb-avatar"><User size={20} /></div>
        <div className="sb-text">
          <div className="sb-driver-name">Driver</div>
          <div className="sb-driver-cnic">{maskCnic(driver.cnic)}</div>
        </div>
      </div>
      <div className="sb-verified sb-text">
        <ShieldCheck size={16} /> CNIC Verified
      </div>

      {/* ===== SECTION: Navigation ===== */}
      <nav className="sb-nav">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `sb-link ${isActive ? "active" : ""}`}
              title={item.label}
            >
              <Icon size={20} />
              <span className="sb-text">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* ===== SECTION: Logout ===== */}
      <button className="sb-link sb-logout" onClick={handleLogout} title="Logout">
        <LogOut size={20} />
        <span className="sb-text">Logout</span>
      </button>
    </aside>
  );
}