// ============================================================
// FILE: src/components/AdminSidebar.jsx
// Admin Panel left sidebar navigation
// ============================================================
import { NavLink, useNavigate } from "react-router-dom";
import {
  Shield,
  LayoutDashboard,
  MapPinned,
  Sliders,
  BarChart3,
  Cpu,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { logoutAdmin } from "../services/adminAuthService.js";

const ADMIN_NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/areas", label: "Areas & Slots", icon: MapPinned },
  { to: "/settings", label: "System Settings", icon: Sliders },
  { to: "/reports", label: "Revenue & ML", icon: BarChart3 },
  { to: "/ai-compare", label: "AI Comparison", icon: Cpu },
];

export default function AdminSidebar({ admin }) {
  const navigate = useNavigate();

  function handleLogout() {
    logoutAdmin();
    navigate("/login");
  }

  return (
    <aside className="sidebar">
      <div className="sb-logo">
        <Shield size={28} />
        <span className="sb-text">
          SmartPark <b>Admin</b>
        </span>
      </div>

      <div className="sb-driver">
        <div className="sb-avatar">
          <Shield size={20} />
        </div>
        <div className="sb-text">
          <div className="sb-driver-name">{admin.username.toUpperCase()}</div>
          <div className="sb-driver-cnic">{admin.role}</div>
        </div>
      </div>

      <div className="sb-verified sb-text">
        <ShieldCheck size={16} /> Control Center Active
      </div>

      <nav className="sb-nav">
        {ADMIN_NAV.map((item) => {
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

      <button className="sb-link sb-logout" onClick={handleLogout} title="Logout">
        <LogOut size={20} />
        <span className="sb-text">Logout</span>
      </button>
    </aside>
  );
}