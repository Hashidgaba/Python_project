// ============================================================
// FILE: src/components/CnicInput.jsx
// CNIC box with LIVE validation (typing ke saath feedback).
// Login aur Signup dono isi ko use karte hain.
// ============================================================
import { useState } from "react";
import { validateCnic } from "../utils/validators.js";

export default function CnicInput({ value, onChange, submitError }) {
  const [badChar, setBadChar] = useState(false);

  // ===== SECTION: Typing handler (sirf digits, max 13) =====
  function handleChange(e) {
    const raw = e.target.value;
    const clean = raw.replace(/\D/g, "").slice(0, 13);
    setBadChar(/\D/.test(raw)); // koi letter/symbol type hua?
    onChange(clean);
  }

  // ===== SECTION: Live status =====
  const typed = value.length > 0;
  const liveError = typed ? validateCnic(value) : "";
  const isValid = typed && !liveError;

  let message = "";
  let tone = "";
  if (badChar) {
    message = "Only numbers are allowed";
    tone = "field-error";
  } else if (isValid) {
    message = "✓ Valid CNIC";
    tone = "field-ok";
  } else if (typed) {
    message = `${value.length}/13 digits`;
    tone = "field-hint";
  } else if (submitError) {
    message = submitError;
    tone = "field-error";
  }

  const boxClass = badChar || (!typed && submitError)
    ? "input-error"
    : isValid ? "input-ok" : "";

  return (
    <div className="field">
      <label>CNIC (13 digits)</label>
      <input
        className={`input ${boxClass}`}
        value={value}
        onChange={handleChange}
        placeholder="e.g. 4210112345678"
        inputMode="numeric"
      />
      {message && <div className={tone}>{message}</div>}
    </div>
  );
}