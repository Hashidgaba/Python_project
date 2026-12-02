// ============================================================
// FILE: src/components/PayField.jsx
// Payment form ka ek field: label + input + error / ok / hint message
// ============================================================
export default function PayField({ label, error, ok, hint, ...inputProps }) {
  return (
    <div className="field">
      <label>{label}</label>
      <input
        className={`input ${error ? "input-error" : ok ? "input-ok" : ""}`}
        {...inputProps}
      />
      {error && <div className="field-error">{error}</div>}
      {!error && ok && <div className="field-ok">{ok}</div>}
      {!error && !ok && hint && <div className="field-hint">{hint}</div>}
    </div>
  );
}