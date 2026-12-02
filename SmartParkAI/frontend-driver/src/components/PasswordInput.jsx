// ============================================================
// FILE: src/components/PasswordInput.jsx
// Password box with show/hide (eye) button
// ============================================================
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function PasswordInput({ value, onChange, placeholder, hasError, autoComplete }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="input-wrap">
      <input
        className={`input ${hasError ? "input-error" : ""}`}
        type={visible ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
      />
      {/* ===== SECTION: Eye button ===== */}
      <button
        type="button"
        className="eye-btn"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? "Hide password" : "Show password"}
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}