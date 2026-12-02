// ============================================================
// FILE: src/pages/Signup.jsx
// Driver registration: 13-digit CNIC + password + confirm
// ============================================================
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout.jsx";
import PasswordInput from "../components/PasswordInput.jsx";
import { validateCnic, validatePassword, validateConfirm } from "../utils/validators.js";
import { signup } from "../services/authService.js";

export default function Signup() {
  const navigate = useNavigate();

  const [cnic, setCnic] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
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
      password: validatePassword(password),
      confirm: validateConfirm(password, confirm),
    };
    setErrors(newErrors);
    if (newErrors.cnic || newErrors.password || newErrors.confirm) return;

    try {
      setLoading(true);
      await signup(cnic, password);
      navigate("/login", { state: { registered: true } });
    } catch (err) {
      setFormError(err.message); // jaise: duplicate account
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <form className="card auth-card" onSubmit={handleSubmit} noValidate>
        <h2>Create account</h2>
        <p className="auth-sub">Register with your CNIC to start parking</p>

        {formError && <div className="banner banner-error">{formError}</div>}

        {/* ===== SECTION: CNIC field ===== */}
        <div className="field">
          <label>CNIC (13 digits)</label>
          <input
            className={`input ${errors.cnic ? "input-error" : ""}`}
            value={cnic}
            onChange={handleCnicChange}
            placeholder="e.g. 4210112345678"
            inputMode="numeric"
          />
          {errors.cnic && <div className="field-error">{errors.cnic}</div>}
        </div>

        {/* ===== SECTION: Password field ===== */}
        <div className="field">
          <label>Password</label>
          <PasswordInput
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            hasError={!!errors.password}
            autoComplete="new-password"
          />
          {errors.password && <div className="field-error">{errors.password}</div>}
        </div>

        {/* ===== SECTION: Confirm password field ===== */}
        <div className="field">
          <label>Confirm password</label>
          <PasswordInput
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Re-enter password"
            hasError={!!errors.confirm}
            autoComplete="new-password"
          />
          {errors.confirm && <div className="field-error">{errors.confirm}</div>}
        </div>

        {/* ===== SECTION: Register button ===== */}
        <button className="btn btn-primary btn-full" disabled={loading}>
          {loading ? "Creating account..." : "Register"}
        </button>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </form>
    </AuthLayout>
  );
}