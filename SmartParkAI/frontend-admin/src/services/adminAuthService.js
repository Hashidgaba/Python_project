// ============================================================
// FILE: frontend-admin/src/services/adminAuthService.js
// Live Admin Authentication (Django REST + JWT + MongoDB Atlas)
// ============================================================
import {
  clearAdminSession,
  getStoredAdmin,
  loginAdmin as apiLoginAdmin,
} from "./api.js";

const ADMIN_SESSION_KEY = "smartpark_admin_session";

export const DEMO_ADMIN = {
  username: "admin",
  password: "password123",
  role: "Super Admin",
};

export async function loginAdmin(username, password) {
  const cleanUser = String(username || "").trim().toLowerCase();

  if (!cleanUser || !password) {
    throw new Error("Username and password are required.");
  }

  // Map demo credentials to seeded backend admin account seamlessly
  const isDemoShortcut =
    cleanUser === DEMO_ADMIN.username && password === DEMO_ADMIN.password;
  const email = isDemoShortcut
    ? "admin@smartpark.pk"
    : cleanUser.includes("@")
    ? cleanUser
    : `${cleanUser}@smartpark.pk`;
  const backendPassword = isDemoShortcut ? "admin123" : password;

  const res = await apiLoginAdmin(email, backendPassword);

  if (res?.user && res.user.role !== "admin") {
    clearAdminSession();
    throw new Error("Access denied. Administrator privileges required.");
  }

  const session = {
    username: res?.user?.name || DEMO_ADMIN.username,
    email: res?.user?.email || email,
    role: DEMO_ADMIN.role,
    loggedInAt: Date.now(),
  };
  localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
  return session;
}

export function logoutAdmin() {
  clearAdminSession();
  localStorage.removeItem(ADMIN_SESSION_KEY);
}

export function getCurrentAdmin() {
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_KEY);
    if (raw) return JSON.parse(raw);
    const stored = getStoredAdmin();
    if (stored) {
      return {
        username: stored.name || "Admin",
        email: stored.email,
        role: DEMO_ADMIN.role,
      };
    }
    return null;
  } catch {
    return null;
  }
}