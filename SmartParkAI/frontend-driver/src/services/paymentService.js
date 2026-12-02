// ============================================================
// FILE: src/services/paymentService.js
// MOCK PAYMENT GATEWAY. Asli gateway (Stripe/JazzCash API) jaisa behave
// karta hai, lekin koi asli paisa nahi. Asli gateway lagana ho to sirf
// processPayment() ke andar ka code badlega, baqi app wohi rahegi.
// Card ka poora number ya CVV kabhi save nahi hota (sirf last 4 digits).
// ============================================================
import {
  validateCardNumber, validateExpiry, validateCvv, validateCardName,
  validateMobile, validateOtp,
} from "../utils/validators.js";

// ===== SECTION: Settings =====
export const PAYMENT_LABEL = { CARD: "Card", JAZZCASH: "JazzCash", EASYPAISA: "Easypaisa" };
export const TEST_OTP = "123456";
const PAYMENTS_KEY = "smartpark_payments";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const inFlight = new Set(); // double payment rokne ke liye

export class PaymentError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

// ===== SECTION: Payment log (Paid / Failed dono save hote hain) =====
function logPayment(entry) {
  try {
    const list = JSON.parse(localStorage.getItem(PAYMENTS_KEY)) || [];
    list.push({ ...entry, at: Date.now() });
    localStorage.setItem(PAYMENTS_KEY, JSON.stringify(list));
  } catch {
    /* log fail ho to payment na roko */
  }
}

const makeTxnId = () =>
  "TXN-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();

function maskedDetail(method, d) {
  if (method === "CARD") return "**** " + String(d.number).slice(-4);
  return d.mobile.slice(0, 4) + "***" + d.mobile.slice(-3);
}

// ===== SECTION: Card charge (test cards) =====
//  4242 4242 4242 4242 -> success (koi bhi aur sahi card bhi success)
//  4000 0000 0000 9995 -> insufficient balance
//  4000 0000 0000 0002 -> declined
//  4000 0000 0000 0119 -> bank timeout
function chargeCard(d) {
  const digits = String(d.number).replace(/\s/g, "");
  const problem =
    validateCardNumber(digits) || validateExpiry(d.expiry) ||
    validateCvv(d.cvv) || validateCardName(d.name);
  if (problem) throw new PaymentError("INVALID_CARD", problem);

  if (digits === "4000000000009995")
    throw new PaymentError("INSUFFICIENT_FUNDS", "Insufficient balance on this card.");
  if (digits === "4000000000000002")
    throw new PaymentError("DECLINED", "Your card was declined by the bank. Please use another card.");
  if (digits === "4000000000000119")
    throw new PaymentError("TIMEOUT", "The bank did not respond in time. You were not charged. Please try again.");
}

// ===== SECTION: Wallet charge (JazzCash / Easypaisa) =====
//  OTP: 123456
//  03001111111 -> insufficient balance
//  03002222222 -> account blocked
//  03003333333 -> timeout
//  baqi koi bhi sahi number -> success
function chargeWallet(d) {
  const problem = validateMobile(d.mobile) || validateOtp(d.otp);
  if (problem) throw new PaymentError("INVALID_WALLET", problem);

  if (d.otp !== TEST_OTP) throw new PaymentError("WRONG_OTP", "Wrong OTP.");

  if (d.mobile === "03001111111")
    throw new PaymentError("INSUFFICIENT_FUNDS", "Insufficient balance in your wallet.");
  if (d.mobile === "03002222222")
    throw new PaymentError("DECLINED", "This wallet account is blocked. Please contact customer support.");
  if (d.mobile === "03003333333")
    throw new PaymentError("TIMEOUT", "The wallet service did not respond in time. You were not charged. Please try again.");
}

// ===== SECTION: Main: payment karo =====
export async function processPayment({ method, details, amount, sessionKey }) {
  if (inFlight.has(sessionKey)) {
    throw new PaymentError("DUPLICATE", "A payment for this parking is already in progress.");
  }
  inFlight.add(sessionKey);

  let masked = "";
  try { masked = maskedDetail(method, details); } catch { /* ignore */ }

  try {
    await delay(1800); // gateway ka processing time

    if (!navigator.onLine) {
      throw new PaymentError("NETWORK", "No internet connection. Please check your network and try again.");
    }
    if (!(amount > 0)) throw new PaymentError("INVALID_AMOUNT", "Invalid payment amount.");

    if (method === "CARD") chargeCard(details);
    else chargeWallet(details);

    const txnId = makeTxnId();
    logPayment({ txnId, status: "SUCCESS", method, amount, detail: masked, sessionKey });
    return { txnId, method, amount };
  } catch (err) {
    logPayment({ status: "FAILED", method, amount, detail: masked, sessionKey, reason: err.code || "ERROR" });
    throw err;
  } finally {
    inFlight.delete(sessionKey);
  }
}