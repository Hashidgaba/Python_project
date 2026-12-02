// ============================================================
// FILE: frontend-driver/src/services/api.js
// Live API Client for SmartPark AI Driver App
// ============================================================

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api";

const TOKEN_KEY = "smartpark_driver_token";
const USER_KEY = "smartpark_driver_user";

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSession(token, user) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function request(endpoint, options = {}) {
  const token = getAuthToken();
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
    throw new Error(data.detail || data.message || "Request failed");
  }
  return data;
}

// ===== 1. Authentication =====
export async function loginDriver(email, password) {
  const res = await request("/auth/login/", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  saveSession(res.token, res.user);
  return res;
}

export async function registerDriver(payload) {
  const res = await request("/auth/register/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  saveSession(res.token, res.user);
  return res;
}

export async function fetchCurrentUser() {
  return request("/auth/me/");
}

// ===== 2. Parking Areas & Live Slots =====
export async function fetchAreas() {
  const res = await request("/areas/");
  return res.areas || [];
}

export async function fetchAreaDetail(areaId) {
  return request(`/areas/${areaId}/`);
}

export async function fetchSlots(areaId = "") {
  const query = areaId ? `?area_id=${encodeURIComponent(areaId)}` : "";
  const res = await request(`/slots/${query}`);
  return res.slots || [];
}

// ===== 3. AI Pathfinding & Occupancy Prediction =====
export async function getAIRecommendedSlot(areaId, preferredType = "standard") {
  return request("/ai/recommend/", {
    method: "POST",
    body: JSON.stringify({
      area_id: areaId,
      preferred_type: preferredType,
    }),
  });
}

export async function getAIOccupancyForecast(areaId) {
  const query = areaId ? `?area_id=${encodeURIComponent(areaId)}` : "";
  return request(`/ai/predict/${query}`);
}

// ===== 4. Bookings & Cancellation =====
export async function fetchMyBookings(userId = "") {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await request(`/bookings/${query}`);
  return res.bookings || [];
}

export async function createBooking(bookingPayload) {
  return request("/bookings/", {
    method: "POST",
    body: JSON.stringify(bookingPayload),
  });
}

export async function cancelBooking(bookingId) {
  return request(`/bookings/${bookingId}/cancel/`, {
    method: "POST",
    body: JSON.stringify({ status: "cancelled" }),
  });
}