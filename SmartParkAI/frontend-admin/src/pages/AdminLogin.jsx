// ============================================================
// FILE: src/pages/AdminLogin.jsx
// Admin Authentication Screen with live validation & password toggle
// ============================================================
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Shield, Eye, EyeOff, Lock, MapPinned, BarChart3, Cpu } from "lucide-react";
import { loginAdmin, DEMO_ADMIN } from "../services/adminAuthService.js";
import { validateAdminLogin } from "../utils/validators.js";
import "../styles/admin.css";

export default function AdminLogin() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");

    const validationErrors = validateAdminLogin(username, password);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    try {
      setLoading(true);
      await loginAdmin(username, password);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setFormError(err.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      {/* Left Brand Panel */}
      <aside className="auth-brand">
        <div className="brand-logo">
          <Shield size={32} />
          <span>
            SmartPark <b>Admin</b>
          </span>
        </div>
        <span className="admin-pill">
          <Lock size={13} /> Restricted Control Center
        </span>
        <h1>Manage parking infrastructure, pricing & AI models.</h1>
        <ul className="brand-points">
          <li>
            <MapPinned size={20} /> Configure areas, slots & vehicle type zones
          </li>
          <li>
            <BarChart3 size={20} /> Monitor live revenue & retrain ML occupancy models
          </li>
          <li>
            <Cpu size={20} /> Benchmark A*, Dijkstra & BFS pathfinding performance
          </li>
        </ul>
      </aside>

      {/* Right Login Form */}
      <main className="auth-form-wrap">
        <form className="card auth-card" onSubmit={handleSubmit} noValidate>
          <h2>Admin Sign In</h2>
          <p className="auth-sub">Authorized administrators only</p>

          {formError && <div className="banner banner-error">{formError}</div>}

          <div className="field">
            <label>Admin Username</label>
            <input
              className={`input ${errors.username ? "input-error" : ""}`}
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setErrors((prev) => ({ ...prev, username: "" }));
              }}
              placeholder="Enter admin username"
              autoComplete="username"
            />
            {errors.username && <div className="field-error">{errors.username}</div>}
          </div>

          <div className="field">
            <label>Password</label>
            <div className="input-wrap">
              <input
                className={`input ${errors.password ? "input-error" : ""}`}
                type={showPass ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrors((prev) => ({ ...prev, password: "" }));
                }}
                placeholder="Enter password"
                autoComplete="current-password"
              />
              <button
                type="button"
                className="eye-btn"
                onClick={() => setShowPass(!showPass)}
                aria-label={showPass ? "Hide password" : "Show password"}
              >
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && <div className="field-error">{errors.password}</div>}
          </div>

          <button className="btn btn-primary btn-full" disabled={loading}>
            {loading ? "Authenticating..." : "Access Admin Panel"}
          </button>

          <div className="auth-hint-box">
            Demo Credentials: <b>{DEMO_ADMIN.username}</b> / <b>{DEMO_ADMIN.password}</b>
          </div>
        </form>
      </main>
    </div>
  );
}