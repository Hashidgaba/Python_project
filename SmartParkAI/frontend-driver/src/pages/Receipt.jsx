// ============================================================
// FILE: src/pages/Receipt.jsx
// Payment ke baad receipt (/receipt/:txnId). Print / Save as PDF.
// ============================================================
import { Link, useParams } from "react-router-dom";
import { Car, CheckCircle2, Printer } from "lucide-react";
import { getCurrentDriver } from "../services/authService.js";
import { getReceipt, TYPE_LABEL } from "../services/parkingService.js";
import { PAYMENT_LABEL } from "../services/paymentService.js";
import { maskCnic, formatMoney, formatDateTime, formatDuration } from "../utils/format.js";
import "../styles/payment.css";

export default function Receipt() {
  const { txnId } = useParams();
  const driver = getCurrentDriver();
  const r = getReceipt({ txnId, cnic: driver.cnic });

  if (!r) {
    return (
      <div>
        <div className="page-head"><h1>Receipt</h1></div>
        <div className="card">Receipt not found. <Link to="/history">Go to parking history</Link></div>
      </div>
    );
  }

  // ===== SECTION: Receipt rows =====
  const rows = [
    ["Transaction ID", r.txnId],
    ["Paid on", formatDateTime(r.paidAt)],
    ["Payment method", PAYMENT_LABEL[r.method]],
    ["Driver", maskCnic(r.cnic)],
    ["Area", r.areaName],
    ["Slot", r.slotNumber],
    ["Car", `${r.carNumber} (${TYPE_LABEL[r.vehicleType]})`],
    ["Parked from", formatDateTime(r.startTime)],
    ["Parked until", formatDateTime(r.endTime)],
    ["Total time", formatDuration(r.minutes)],
    ["Rate", `Rs. ${r.ratePerHour}/hr (pro-rata)`],
  ];

  return (
    <div>
      <div className="page-head no-print">
        <h1>Payment successful</h1>
        <p>Your slot is free again. Thank you!</p>
      </div>

      <div className="receipt">
        <div className="receipt-head">
          <div className="brand-mini"><Car size={22} /> SmartPark <b>AI</b></div>
          <span className="paid-badge"><CheckCircle2 size={16} /> PAID</span>
        </div>
        <h2>Parking Receipt</h2>

        {rows.map(([label, value]) => (
          <div className="bill-row" key={label}><span>{label}</span><b>{value}</b></div>
        ))}

        <div className="bill-total"><span>Amount paid</span><b>{formatMoney(r.amount)}</b></div>
        <p className="receipt-foot">Computer generated receipt (demo payment).</p>
      </div>

      <div className="receipt-actions no-print">
        <button className="btn btn-primary" onClick={() => window.print()}>
          <Printer size={16} /> Print / Save as PDF
        </button>
        <Link className="btn btn-ghost" to="/dashboard">Dashboard</Link>
        <Link className="btn btn-ghost" to="/history">Parking history</Link>
      </div>
    </div>
  );
}