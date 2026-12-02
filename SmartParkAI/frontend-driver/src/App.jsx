// ============================================================
// FILE: src/App.jsx
// Saare routes yahan. Naya page: ek <Route> line add karo.
// ============================================================
import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Parking from "./pages/Parking.jsx";
import ParkingHistory from "./pages/ParkingHistory.jsx";
import Checkout from "./pages/Checkout.jsx";
import Receipt from "./pages/Receipt.jsx";
import DriverLayout from "./layouts/DriverLayout.jsx";

export default function App() {
  return (
    <Routes>
      {/* ===== SECTION: Public pages ===== */}
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      {/* ===== SECTION: Driver pages (sidebar + header ke saath) ===== */}
      <Route element={<DriverLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/parking" element={<Parking />} />
        <Route path="/checkout/:slotId" element={<Checkout />} />
        <Route path="/receipt/:txnId" element={<Receipt />} />
        <Route path="/history" element={<ParkingHistory />} />
      </Route>

      {/* ===== SECTION: Default ===== */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}