// ============================================================
// FILE: frontend-driver/src/services/authService.js
// Live Backend Authentication (Django REST + MongoDB Atlas)
// ============================================================
import {
  clearSession,
  getStoredUser,
  loginDriver,
  registerDriver,
} from "./api.js";

const SESSION_KEY = "smartpark_session";

function cnicToEmail(cnic) {
  const clean = String(cnic || "").trim();
  if (clean.includes("@")) return clean.toLowerCase();
  const digits = clean.replace(/[^0-9a-zA-Z]/g, "");
  return `${digits || "driver"}@driver.smartpark.pk`;
}

// ===== SECTION: Signup =====
export async function signup(cnic, password) {
  const cleanCnic = String(cnic || "").trim();
  if (!cleanCnic || !password) {
    throw new Error("CNIC and password are required");
  }

  const email = cnicToEmail(cleanCnic);
  const res = await registerDriver({
    name: `Driver (${cleanCnic})`,
    email,
    password,
    phone: "+92 300 0000000",
    vehicle_plate: "KHI-2026",
    vehicle_type: "Sedan",
  });

  const session = {
    cnic: cleanCnic,
    userId: res.user?.id || "usr_driver_01",
    email,
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

// ===== SECTION: Login =====
export async function login(cnic, password) {
  const cleanCnic = String(cnic || "").trim();
  if (!cleanCnic || !password) {
    throw new Error("CNIC and password are required");
  }

  const email = cnicToEmail(cleanCnic);
  const res = await loginDriver(email, password);

  const session = {
    cnic: cleanCnic,
    userId: res.user?.id || "usr_driver_01",
    email,
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

// ===== SECTION: Session =====
export function logout() {
  clearSession();
  localStorage.removeItem(SESSION_KEY);
}

export function getCurrentDriver() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw);
    const stored = getStoredUser();
    if (stored) return { cnic: stored.name, userId: stored.id, email: stored.email };
    return null;
  } catch {
    return null;
  }
}