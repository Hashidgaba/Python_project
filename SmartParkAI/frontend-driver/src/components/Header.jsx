// ============================================================
// FILE: src/components/Header.jsx
// Top bar: sidebar toggle, live pill, area dropdown, clock, profile
// ============================================================
import { useEffect, useState } from "react";
import { Menu, User } from "lucide-react";
import { AREAS } from "../data/mockAreas.js";
import { useArea } from "../context/AreaContext.jsx";
import { maskCnic } from "../utils/format.js";

export default function Header({ driver, onToggleSidebar }) {
  const { selectedAreaId, setSelectedAreaId } = useArea();
  const [now, setNow] = useState(new Date());

  // ===== SECTION: Live clock (har second update) =====
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const time = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

  return (
    <header className="topbar">
      {/* ===== SECTION: Sidebar toggle ===== */}
      <button className="icon-btn" onClick={onToggleSidebar} aria-label="Toggle sidebar">
        <Menu size={22} />
      </button>

      {/* ===== SECTION: Live pill ===== */}
      <div className="live-pill"><span className="live-dot" /> Live</div>

      {/* ===== SECTION: Area dropdown ===== */}
      <div className="area-select">
        <span>Area:</span>
        <select
          className="input"
          value={selectedAreaId}
          onChange={(e) => setSelectedAreaId(e.target.value)}
        >
          {AREAS.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
      </div>

      <div className="topbar-spacer" />

      {/* ===== SECTION: Clock ===== */}
      <div className="topbar-clock">{time}</div>

      {/* ===== SECTION: Profile ===== */}
      <div className="topbar-profile">
        <div className="sb-avatar"><User size={18} /></div>
        <span className="topbar-cnic">{maskCnic(driver.cnic)}</span>
      </div>
    </header>
  );
}