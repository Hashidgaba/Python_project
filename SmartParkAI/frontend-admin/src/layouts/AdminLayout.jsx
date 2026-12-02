// ============================================================
// FILE: src/layouts/AdminLayout.jsx
// Protected Admin Layout (Sidebar + Topbar + Content Outlet)
// ============================================================
import { useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import AdminSidebar from "../components/AdminSidebar.jsx";
import AdminHeader from "../components/AdminHeader.jsx";
import { getCurrentAdmin } from "../services/adminAuthService.js";
import "../styles/admin.css";

export default function AdminLayout() {
  const admin = getCurrentAdmin();
  const [collapsed, setCollapsed] = useState(window.innerWidth < 900);

  if (!admin) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className={`shell ${collapsed ? "collapsed" : ""}`}>
      <AdminSidebar admin={admin} />
      <div className="shell-main">
        <AdminHeader onToggleSidebar={() => setCollapsed(!collapsed)} />
        <main className="shell-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}