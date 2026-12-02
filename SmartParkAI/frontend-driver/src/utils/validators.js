// ============================================================
// FILE: src/utils/validators.js
// Form validation rules. Har function error text return karta hai,
// aur sahi input par khali string "" return karta hai.
// ============================================================

// ===== SECTION: CNIC (13 digit, sirf numbers) =====
export function validateCnic(value) {
  if (!value) return "CNIC is required";
  if (!/^\d+$/.test(value)) return "CNIC must contain numbers only";
  if (value.length !== 13) return "CNIC must be exactly 13 digits";
  return "";
}

// ===== SECTION: Password =====
export function validatePassword(value) {
  if (!value) return "Password is required";
  if (value.length < 6) return "Password must be at least 6 characters";
  return "";
}

// ===== SECTION: Confirm password =====
export function validateConfirm(password, confirm) {
  if (!confirm) return "Please confirm your password";
  if (password !== confirm) return "Passwords do not match";
  return "";
}

// ===== SECTION: Car number (jaise ABC-123 ya LEB-1234) =====
// User "abc123" likhe to bhi theek hai, hum "ABC-123" bana dete hain.
export function normalizeCarNumber(value) {
  const clean = String(value).toUpperCase().replace(/[^A-Z0-9]/g, "");
  const match = clean.match(/^([A-Z]{2,3})(\d{3,4})$/);
  return match ? `${match[1]}-${match[2]}` : null;
}

export function validateCarNumber(value) {
  if (!value || !value.trim()) return "Car number is required";
  if (!normalizeCarNumber(value)) return "Use a valid format, e.g. ABC-123 or LEB-1234";
  return "";
}

// ===== SECTION: Card validation =====
// Luhn check: asli cards wala formula (galat number pakadta hai)
export function luhnValid(digits) {
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export function validateCardNumber(value) {
  const d = String(value).replace(/\s/g, "");
  if (!d) return "Card number is required";
  if (!/^\d+$/.test(d)) return "Card number must contain numbers only";
  if (d.length !== 16) return "Card number must be 16 digits";
  if (!luhnValid(d)) return "This card number is not valid";
  return "";
}

export function validateExpiry(value) {
  if (!value) return "Expiry date is required";
  const m = value.match(/^(\d{2})\/(\d{2})$/);
  if (!m) return "Use MM/YY format";
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return "Month must be between 01 and 12";
  const endOfMonth = new Date(year, month, 0, 23, 59, 59); // card mahine ke aakhir tak chalta hai
  if (endOfMonth < new Date()) return "This card has expired";
  if (year > new Date().getFullYear() + 15) return "Expiry year is too far ahead";
  return "";
}

export function validateCvv(value) {
  if (!value) return "CVV is required";
  if (!/^\d{3}$/.test(value)) return "CVV must be 3 digits";
  return "";
}

export function validateCardName(value) {
  if (!value.trim()) return "Card holder name is required";
  if (!/^[A-Za-z][A-Za-z .'-]{2,}$/.test(value.trim())) return "Enter the name as printed on the card";
  return "";
}

// ===== SECTION: JazzCash / Easypaisa =====
export function validateMobile(value) {
  if (!value) return "Mobile number is required";
  if (!/^\d+$/.test(value)) return "Mobile number must contain numbers only";
  if (!/^03\d{9}$/.test(value)) return "Use 11 digits starting with 03 (e.g. 03001234567)";
  return "";
}

export function validateOtp(value) {
  if (!value) return "OTP is required";
  if (!/^\d{6}$/.test(value)) return "OTP must be 6 digits";
  return "";
}