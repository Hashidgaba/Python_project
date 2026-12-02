// ============================================================
// FILE: src/utils/validators.js
// Admin forms ki strict validation rules
// ============================================================

export function validateAdminLogin(username, password) {
  const errors = {};
  if (!username || !username.trim()) {
    errors.username = "Admin username is required";
  }
  if (!password) {
    errors.password = "Password is required";
  } else if (password.length < 5) {
    errors.password = "Password must be at least 5 characters";
  }
  return errors;
}

export function validateAreaForm({ name, totalSlots }, existingAreas = [], editId = null) {
  const errors = {};
  const cleanName = String(name || "").trim();

  if (!cleanName) {
    errors.name = "Area name is required";
  } else if (cleanName.length < 3) {
    errors.name = "Area name must be at least 3 characters";
  } else if (
    existingAreas.some(
      (a) => a.id !== editId && a.name.toLowerCase() === cleanName.toLowerCase()
    )
  ) {
    errors.name = "An area with this name already exists";
  }

  const slotsNum = Number(totalSlots);
  if (!Number.isInteger(slotsNum) || slotsNum < 5 || slotsNum > 120) {
    errors.totalSlots = "Total slots must be a whole number between 5 and 120";
  }

  return errors;
}

export function validateSettingsForm({ ratePerHour, timeoutMinutes }) {
  const errors = {};
  const rate = Number(ratePerHour);
  const timeout = Number(timeoutMinutes);

  if (Number.isNaN(rate) || rate < 10 || rate > 5000) {
    errors.ratePerHour = "Hourly rate must be between Rs. 10 and Rs. 5,000";
  }

  if (!Number.isInteger(timeout) || timeout < 1 || timeout > 60) {
    errors.timeoutMinutes = "Reservation timeout must be between 1 and 60 minutes";
  }

  return errors;
}