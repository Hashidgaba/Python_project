// ============================================================
// FILE: src/layouts/DriverLayout.jsx
// Driver ke saare pages isi frame me khulte hain
// (sidebar + header + page). Login na ho to Login par bhej deta hai.
// ============================================================
import { useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar.jsx";
import Header from "../components/Header.jsx";
import { AreaProvider } from "../context/AreaContext.jsx";
import { getCurrentDriver } from "../services/authService.js";
import "../styles/driver.css";

export default function DriverLayout() {
  const driver = getCurrentDriver();
  // chhoti screen par sidebar by default band
  const [collapsed, setCollapsed] = useState(window.innerWidth < 900);

  // ===== SECTION: Login guard =====
  if (!driver) return <Navigate to="/login" replace />;

  return (
    <AreaProvider>
      <div className={`shell ${collapsed ? "collapsed" : ""}`}>
        <Sidebar driver={driver} />
        <div className="shell-main">
          <Header driver={driver} onToggleSidebar={() => setCollapsed(!collapsed)} />
          <main className="shell-content">
            <Outlet />
          </main>
        </div>
      </div>
    </AreaProvider>
  );
}