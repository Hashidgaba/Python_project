// ============================================================
// FILE: src/utils/format.js
// Display helpers
// ============================================================

// ===== SECTION: CNIC masking (sirf last 4 digits dikhao) =====
export function maskCnic(cnic) {
  if (!cnic) return "";
  return "*********" + cnic.slice(-4);
}

// ===== SECTION: Money, date aur duration =====
export function formatMoney(n) {
  return `Rs. ${Number(n).toFixed(2)}`;
}

export function formatDateTime(ts) {
  return new Date(ts).toLocaleString("en-GB", {
    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: true,
  });
}

export function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}