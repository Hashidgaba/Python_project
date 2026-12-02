// ============================================================
// FILE: src/pages/ParkingHistory.jsx
// Driver ki purani parkings (latest pehle) + total
// ============================================================
import { Link } from "react-router-dom";
import { getCurrentDriver } from "../services/authService.js";
import { getHistory, TYPE_LABEL } from "../services/parkingService.js";
import { PAYMENT_LABEL } from "../services/paymentService.js";
import { formatMoney, formatDateTime, formatDuration } from "../utils/format.js";
import "../styles/payment.css";

export default function ParkingHistory() {
  const driver = getCurrentDriver();
  const records = getHistory(driver.cnic);
  const total = records.reduce((sum, r) => sum + r.amount, 0);

  return (
    <div>
      <div className="page-head">
        <h1>Parking History</h1>
        <p>{records.length} visit(s) - total paid {formatMoney(total)}</p>
      </div>

      {records.length === 0 ? (
        <div className="card">No parking history yet. Reserve a slot to get started.</div>
      ) : (
        <div className="card table-wrap">
          <table className="history-table">
            <thead>
              <tr>
                <th>Area</th><th>Slot</th><th>Car</th><th>Arrival</th>
                <th>Departure</th><th>Time</th><th>Method</th><th>Paid</th><th>Receipt</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.txnId}>
                  <td>{r.areaName}</td>
                  <td>{r.slotNumber}</td>
                  <td>{r.carNumber}<small>{TYPE_LABEL[r.vehicleType]}</small></td>
                  <td>{formatDateTime(r.startTime)}</td>
                  <td>{formatDateTime(r.endTime)}</td>
                  <td>{formatDuration(r.minutes)}</td>
                  <td>{PAYMENT_LABEL[r.method]}</td>
                  <td className="paid">{formatMoney(r.amount)}</td>
                  <td><Link to={`/receipt/${r.txnId}`}>View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}