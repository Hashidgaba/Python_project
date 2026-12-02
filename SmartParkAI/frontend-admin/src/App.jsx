// ============================================================
// FILE: src/App.jsx
// Admin Panel Routing
// ============================================================
import { Routes, Route, Navigate } from "react-router-dom";
import AdminLogin from "./pages/AdminLogin.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import AreasManager from "./pages/AreasManager.jsx";
import SystemSettings from "./pages/SystemSettings.jsx";
import RevenueReports from "./pages/RevenueReports.jsx";
import AiComparison from "./pages/AiComparison.jsx";
import AdminLayout from "./layouts/AdminLayout.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AdminLogin />} />

      <Route element={<AdminLayout />}>
        <Route path="/dashboard" element={<AdminDashboard />} />
        <Route path="/areas" element={<AreasManager />} />
        <Route path="/settings" element={<SystemSettings />} />
        <Route path="/reports" element={<RevenueReports />} />
        <Route path="/ai-compare" element={<AiComparison />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}