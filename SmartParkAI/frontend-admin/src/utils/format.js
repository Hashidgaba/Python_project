// ============================================================
// FILE: src/utils/format.js
// Admin Panel formatting helpers
// ============================================================

export function maskCnic(cnic) {
  if (!cnic) return "N/A";
  const str = String(cnic);
  if (str.length < 4) return str;
  return "*********" + str.slice(-4);
}

export function formatMoney(n) {
  return `Rs. ${Number(n || 0).toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(ts) {
  if (!ts) return "-";
  return new Date(ts).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatDuration(minutes) {
  const mins = Math.max(0, Number(minutes || 0));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}