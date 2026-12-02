// ============================================================
// FILE: src/pages/Login.jsx
// Driver login: CNIC + password
// ============================================================
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import AuthLayout from "../components/AuthLayout.jsx";
import PasswordInput from "../components/PasswordInput.jsx";
import { validateCnic } from "../utils/validators.js";
import { login } from "../services/authService.js";
import CnicInput from "../components/CnicInput.jsx";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const justRegistered = location.state?.registered; // signup ke baad success message

  const [cnic, setCnic] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  // ===== SECTION: CNIC input (sirf digits, max 13) =====
  function handleCnicChange(e) {
    setCnic(e.target.value.replace(/\D/g, "").slice(0, 13));
  }

  // ===== SECTION: Submit =====
  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");

    const newErrors = {
      cnic: validateCnic(cnic),
      password: password ? "" : "Password is required",
    };
    setErrors(newErrors);
    if (newErrors.cnic || newErrors.password) return;

    try {
      setLoading(true);
      await login(cnic, password);
      navigate("/dashboard");
    } catch (err) {
      setFormError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <form className="card auth-card" onSubmit={handleSubmit} noValidate>
        <h2>Welcome back</h2>
        <p className="auth-sub">Login to find and reserve parking</p>

        {/* ===== SECTION: Banners ===== */}
        {justRegistered && (
          <div className="banner banner-success">Account created. Please login.</div>
        )}
        {formError && <div className="banner banner-error">{formError}</div>}

        {/* ===== SECTION: CNIC field ===== */}
              {/* ===== SECTION: CNIC field ===== */}
        <CnicInput
          value={cnic}
          onChange={(v) => { setCnic(v); setErrors((p) => ({ ...p, cnic: "" })); }}
          submitError={errors.cnic}
        />

        {/* ===== SECTION: Password field ===== */}
        <div className="field">
          <label>Password</label>
          <PasswordInput
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            hasError={!!errors.password}
            autoComplete="current-password"
          />
          {errors.password && <div className="field-error">{errors.password}</div>}
        </div>

        {/* ===== SECTION: Login button ===== */}
        <button className="btn btn-primary btn-full" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>

        <p className="auth-switch">
          New driver? <Link to="/signup">Create account</Link>
        </p>
        
      </form>
    </AuthLayout>
  );
}