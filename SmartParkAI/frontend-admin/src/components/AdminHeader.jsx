// ============================================================
// FILE: src/components/AdminHeader.jsx
// Top bar: sidebar toggle, live system pill, live clock
// ============================================================
import { useEffect, useState } from "react";
import { Menu } from "lucide-react";

export default function AdminHeader({ onToggleSidebar }) {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const time = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return (
    <header className="topbar">
      <button className="icon-btn" onClick={onToggleSidebar} aria-label="Toggle sidebar">
        <Menu size={22} />
      </button>

      <div className="live-pill">
        <span className="live-dot" /> Admin Live Monitor
      </div>

      <div className="topbar-spacer" />

      <div className="topbar-clock">{time}</div>
    </header>
  );
}