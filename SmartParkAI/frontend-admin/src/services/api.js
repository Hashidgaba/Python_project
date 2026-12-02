// ============================================================
// FILE: frontend-admin/src/services/api.js
// Live API Client for SmartPark AI Admin Panel
// ============================================================

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api";

const ADMIN_TOKEN_KEY = "smartpark_admin_token";
const ADMIN_USER_KEY = "smartpark_admin_user";

export function getAdminToken() {
  return localStorage.getItem(ADMIN_TOKEN_KEY) || "";
}

export function getStoredAdmin() {
  try {
    const raw = localStorage.getItem(ADMIN_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveAdminSession(token, user) {
  if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token);
  if (user) localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(user));
}

export function clearAdminSession() {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem(ADMIN_USER_KEY);
}

async function request(endpoint, options = {}) {
  const token = getAdminToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.detail || data.message || "Admin API request failed");
  }
  return data;
}

// ===== 1. Admin Auth =====
export async function loginAdmin(email, password) {
  const res = await request("/auth/login/", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  saveAdminSession(res.token, res.user);
  return res;
}

// ===== 2. Dashboard KPIs, Areas, Bookings & Payments =====
export async function fetchAdminOverview() {
  return request("/admin/overview/");
}

export async function fetchAllAreas() {
  const res = await request("/areas/");
  return res.areas || [];
}

export async function fetchAllBookings() {
  const res = await request("/bookings/");
  return res.bookings || [];
}

// ===== 3. Zone & Slot Management =====
export async function createParkingZone(payload) {
  return request("/admin/areas/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateSlotStatus(slotId, updates) {
  return request(`/admin/slots/${slotId}/`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
}

export async function deleteSlot(slotId) {
  return request(`/admin/slots/${slotId}/`, {
    method: "DELETE",
  });
}

export async function updateBookingStatus(bookingId, status) {
  return request(`/bookings/${bookingId}/`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

// ===== 4. AI Forecasting & ML Benchmarks =====
export async function fetchAIBenchmarks() {
  const res = await request("/ai/benchmarks/");
  return res.benchmarks || [];
}

export async function fetchAreaForecast(areaId) {
  const query = areaId ? `?area_id=${encodeURIComponent(areaId)}` : "";
  return request(`/ai/predict/${query}`);
}

// ===== 5. Global System Settings =====
export async function fetchSystemSettings() {
  const res = await request("/admin/settings/");
  return res.settings || {};
}

export async function saveSystemSettings(updates) {
  return request("/admin/settings/", {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
}