// ============================================================
// FILE: src/components/AuthLayout.jsx
// Login aur Signup dono ka common layout (left: brand, right: form)
// ============================================================
import { Car, MapPinned, BrainCircuit, Clock3 } from "lucide-react";
import "../styles/auth.css";

export default function AuthLayout({ children }) {
  return (
    <div className="auth-page">
      {/* ===== SECTION: Left brand panel ===== */}
      <aside className="auth-brand">
        <div className="brand-logo">
          <Car size={32} />
          <span>SmartPark <b>AI</b></span>
        </div>
        <h1>Find, reserve and pay for parking in minutes.</h1>
        <ul className="brand-points">
          <li><MapPinned size={20} /> Live 3D view of every parking slot</li>
          <li><BrainCircuit size={20} /> AI picks the nearest free slot for you</li>
          <li><Clock3 size={20} /> Pay only for the minutes you park</li>
        </ul>
      </aside>

      {/* ===== SECTION: Right form area ===== */}
      <main className="auth-form-wrap">{children}</main>
    </div>
  );
}