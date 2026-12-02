// ============================================================
// FILE: src/pages/Checkout.jsx
// Exit ke baad bill + payment gateway page (/checkout/:slotId)
// NOTE: bill us waqt ka freeze hota hai jab ye page khulta hai.
// ============================================================
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CreditCard, Smartphone, Lock } from "lucide-react";
import PayField from "../components/PayField.jsx";
import { getCurrentDriver } from "../services/authService.js";
import { getBill, completeSession } from "../services/parkingService.js";
import { processPayment, PAYMENT_LABEL, TEST_OTP } from "../services/paymentService.js";
import {
  validateCardNumber, validateExpiry, validateCvv, validateCardName,
  validateMobile, validateOtp,
} from "../utils/validators.js";
import { formatMoney, formatDateTime, formatDuration } from "../utils/format.js";
import { TYPE_LABEL } from "../services/parkingService.js";
import "../styles/payment.css";

export default function Checkout() {
  const { slotId } = useParams();
  const navigate = useNavigate();
  const driver = getCurrentDriver();

  // ===== SECTION: State =====
  const [bill] = useState(() => getBill({ slotId, cnic: driver.cnic }));
  const [method, setMethod] = useState("CARD");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [cardName, setCardName] = useState("");
  const [mobile, setMobile] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [wrongOtp, setWrongOtp] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [payError, setPayError] = useState("");

  // ===== SECTION: Bill nahi mila (pehle hi pay ho chuka ya galat link) =====
  if (!bill) {
    return (
      <div>
        <div className="page-head"><h1>Checkout</h1></div>
        <div className="card">
          No active parking found for this slot. It may already be paid.{" "}
          <Link to="/history">View parking history</Link>
        </div>
      </div>
    );
  }

  const isCard = method === "CARD";
  const walletName = PAYMENT_LABEL[method];
  const walletBlocked = wrongOtp >= 3;
  const digits = cardNumber.replace(/\s/g, "");

  // ===== SECTION: Live validation messages =====
  const numberErr = digits.length === 16 || submitted ? validateCardNumber(cardNumber) : "";
  const expiryErr = expiry.length === 5 || submitted ? validateExpiry(expiry) : "";
  const cvvErr = cvv.length === 3 || submitted ? validateCvv(cvv) : "";
  const nameErr = cardName.length >= 3 || submitted ? validateCardName(cardName) : "";
  const mobileErr =
    mobile.length === 11 || submitted || (mobile.length >= 2 && !mobile.startsWith("03"))
      ? validateMobile(mobile) : "";
  const otpErr = otp.length === 6 || submitted ? validateOtp(otp) : "";

  // ===== SECTION: Typing handlers =====
  function handleCardNumber(e) {
    const d = e.target.value.replace(/\D/g, "").slice(0, 16);
    setCardNumber(d.replace(/(.{4})/g, "$1 ").trim());
  }
  function handleExpiry(e) {
    const d = e.target.value.replace(/\D/g, "").slice(0, 4);
    setExpiry(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
  }
  function switchMethod(m) {
    setMethod(m);
    setSubmitted(false);
    setPayError("");
  }

  // ===== SECTION: Wallet: OTP bhejna (mock) =====
  function handleSendOtp() {
    if (validateMobile(mobile)) {
      setSubmitted(true);
      return;
    }
    setSubmitted(false);
    setOtpSent(true);
    setPayError("");
  }

  // ===== SECTION: Pay =====
  async function handlePay(e) {
    e.preventDefault();
    if (processing) return; // double click se bachao
    setSubmitted(true);
    setPayError("");

    let details;
    if (isCard) {
      const problem =
        validateCardNumber(cardNumber) || validateExpiry(expiry) ||
        validateCvv(cvv) || validateCardName(cardName);
      if (problem) return;
      details = { number: digits, expiry, cvv, name: cardName };
    } else {
      if (validateMobile(mobile)) return;
      if (!otpSent) return setPayError("Please tap Send OTP first.");
      if (validateOtp(otp)) return;
      details = { mobile, otp };
    }

    try {
      setProcessing(true);
      const result = await processPayment({
        method, details, amount: bill.amount, sessionKey: bill.slotId,
      });
      const record = completeSession({
        bill, cnic: driver.cnic, txnId: result.txnId, method,
      });
      navigate(`/receipt/${record.txnId}`, { replace: true });
    } catch (err) {
      if (err.code === "WRONG_OTP") {
        const count = wrongOtp + 1;
        setWrongOtp(count);
        setOtp("");
        setSubmitted(false);
        setPayError(
          count >= 3
            ? "Too many wrong OTP attempts. Wallet payment is blocked. Please use another method."
            : `Wrong OTP. ${3 - count} attempt(s) left.`
        );
      } else {
        setPayError(err.message || "Payment failed. Please try again.");
      }
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div>
      <div className="page-head">
        <h1>Checkout</h1>
        <p>Review your bill and pay to exit</p>
      </div>

      <div className="checkout">
        {/* ===== SECTION: Bill summary ===== */}
        <div className="card bill">
          <h2>Parking bill</h2>
          <div className="bill-row"><span>Area</span><b>{bill.areaName}</b></div>
          <div className="bill-row"><span>Slot</span><b>{bill.slotNumber}</b></div>
          <div className="bill-row"><span>Car</span><b>{bill.carNumber} ({TYPE_LABEL[bill.vehicleType]})</b></div>
          <div className="bill-row"><span>Parked from</span><b>{formatDateTime(bill.startTime)}</b></div>
          <div className="bill-row"><span>Until</span><b>{formatDateTime(bill.endTime)}</b></div>
          <div className="bill-row"><span>Total time</span><b>{formatDuration(bill.minutes)}</b></div>
          <div className="bill-row"><span>Rate</span><b>Rs. {bill.ratePerHour}/hr (pro-rata)</b></div>
          <div className="bill-total"><span>Total bill</span><b>{formatMoney(bill.amount)}</b></div>
        </div>

        {/* ===== SECTION: Payment form ===== */}
        <form className="card pay-form" onSubmit={handlePay} noValidate>
          <h2>Payment method</h2>

          <div className="pay-tabs">
            {Object.keys(PAYMENT_LABEL).map((m) => (
              <button
                type="button"
                key={m}
                className={method === m ? "on" : ""}
                onClick={() => switchMethod(m)}
                disabled={processing}
              >
                {m === "CARD" ? <CreditCard size={16} /> : <Smartphone size={16} />}
                {PAYMENT_LABEL[m]}
              </button>
            ))}
          </div>

          {payError && <div className="banner banner-error">{payError}</div>}

          <fieldset className="pay-fields" disabled={processing}>
            {/* ===== SECTION: Card form ===== */}
            {isCard && (
              <>
                <PayField
                  label="Card holder name"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value.replace(/[^A-Za-z .'-]/g, "").slice(0, 40))}
                  placeholder="Name on card"
                  error={nameErr}
                  autoComplete="off"
                />
                <PayField
                  label="Card number"
                  value={cardNumber}
                  onChange={handleCardNumber}
                  placeholder="1234 5678 9012 3456"
                  inputMode="numeric"
                  error={numberErr}
                  ok={digits.length === 16 && !numberErr ? "✓ Valid card number" : ""}
                  hint={digits.length > 0 && digits.length < 16 ? `${digits.length}/16 digits` : ""}
                  autoComplete="off"
                />
                <div className="row2">
                  <PayField
                    label="Expiry (MM/YY)"
                    value={expiry}
                    onChange={handleExpiry}
                    placeholder="MM/YY"
                    inputMode="numeric"
                    error={expiryErr}
                    ok={expiry.length === 5 && !expiryErr ? "✓ OK" : ""}
                    autoComplete="off"
                  />
                  <PayField
                    label="CVV"
                    type="password"
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value.replace(/\D/g, "").slice(0, 3))}
                    placeholder="123"
                    inputMode="numeric"
                    error={cvvErr}
                    autoComplete="off"
                  />
                </div>
              </>
            )}

            {/* ===== SECTION: Wallet form (JazzCash / Easypaisa) ===== */}
            {!isCard && !walletBlocked && (
              <>
                <PayField
                  label={`${walletName} mobile number`}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 11))}
                  placeholder="03001234567"
                  inputMode="numeric"
                  error={mobileErr}
                  ok={mobile.length === 11 && !mobileErr ? "✓ Valid number" : ""}
                  hint={mobile.length > 0 && mobile.length < 11 ? `${mobile.length}/11 digits` : ""}
                  disabled={otpSent}
                />
                {!otpSent ? (
                  <button type="button" className="btn btn-ghost btn-full" onClick={handleSendOtp}>
                    Send OTP
                  </button>
                ) : (
                  <>
                    <div className="banner banner-success">
                      OTP sent to {mobile}. (Demo OTP: {TEST_OTP})
                    </div>
                    <PayField
                      label="Enter OTP"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="6-digit OTP"
                      inputMode="numeric"
                      error={otpErr}
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => { setOtpSent(false); setOtp(""); setPayError(""); }}
                    >
                      Change number
                    </button>
                  </>
                )}
              </>
            )}
          </fieldset>

          {/* ===== SECTION: Pay button ===== */}
          <button
            className="btn btn-primary btn-full"
            disabled={processing || (!isCard && walletBlocked)}
          >
            {processing ? "Processing payment..." : `Pay ${formatMoney(bill.amount)}`}
          </button>
          <p className="secure-note"><Lock size={13} /> Demo gateway. No real money is charged and card details are never stored.</p>

          {/* ===== SECTION: Test details (viva demo ke liye) ===== */}
          <details className="test-box">
            <summary>Test payment details</summary>
            <p><b>Card</b> (any future expiry, any 3-digit CVV):</p>
            <ul>
              <li>4242 4242 4242 4242: success</li>
              <li>4000 0000 0000 9995: insufficient balance</li>
              <li>4000 0000 0000 0002: declined</li>
              <li>4000 0000 0000 0119: bank timeout</li>
            </ul>
            <p><b>JazzCash / Easypaisa</b> (OTP {TEST_OTP}):</p>
            <ul>
              <li>Any 03XXXXXXXXX number: success</li>
              <li>03001111111: insufficient balance</li>
              <li>03002222222: account blocked</li>
              <li>03003333333: timeout</li>
            </ul>
          </details>
        </form>
      </div>
    </div>
  );
}