// ============================================================
// FILE: frontend-driver/src/services/parkingService.js
// Live Parking Engine synced with Django + MongoDB Atlas
// ============================================================
import { AREAS, generateSlots } from "../data/mockAreas.js";
import { RATE_PER_HOUR, RESERVATION_TIMEOUT_MIN } from "../config.js";
import {
  cancelBooking,
  createBooking,
  fetchAreas,
  getAuthToken,
  getStoredUser,
} from "./api.js";

const STORE_KEY = "smartpark_bookings";
const HISTORY_KEY = "smartpark_history";
const LIVE_SETTINGS_KEY = "smartpark_driver_live_settings";
const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api";

// Live backend mirror state
let _backendAreas = [];
const _backendSlotsByArea = {};
const _slotBridge = {};
let _syncStarted = false;

// ===== SECTION: Labels =====
export const TYPE_LABEL = {
  CAR: "Car",
  BIKE: "Bike",
  EV: "EV",
  DISABLED: "Special needs",
};

// ===== SECTION: Strict Rule — Jis type ka slot ho sirf wahi vehicle park ho =====
export function canUseSlot(vehicleType, slotType) {
  return (
    String(vehicleType || "").toUpperCase() ===
    String(slotType || "").toUpperCase()
  );
}

// ===== SECTION: Live Tariff & Timeout from Admin Settings =====
function getLiveConfig() {
  try {
    const raw = JSON.parse(localStorage.getItem(LIVE_SETTINGS_KEY) || "{}");
    return {
      ratePerHour:
        Number(raw.ratePerHour) > 0 ? Number(raw.ratePerHour) : RATE_PER_HOUR,
      timeoutMinutes:
        Number(raw.timeoutMinutes) > 0
          ? Number(raw.timeoutMinutes)
          : RESERVATION_TIMEOUT_MIN,
    };
  } catch {
    return {
      ratePerHour: RATE_PER_HOUR,
      timeoutMinutes: RESERVATION_TIMEOUT_MIN,
    };
  }
}

function mapBackendStatus(st) {
  const s = String(st || "").toLowerCase();
  if (s === "occupied") return "OCCUPIED";
  if (s === "reserved") return "RESERVED";
  return "FREE";
}

function mapBackendType(tp) {
  const t = String(tp || "").toUpperCase();
  if (t === "EV") return "EV";
  if (t === "BIKE") return "BIKE";
  if (t === "DISABLED" || t === "VIP") return "DISABLED";
  return "CAR";
}

function buildSlotsForArea(area) {
  if (!area) return [];
  if (Array.isArray(_backendSlotsByArea[area.id]) && _backendSlotsByArea[area.id].length > 0) {
    return _backendSlotsByArea[area.id];
  }
  const generated = generateSlots(area);
  if (Array.isArray(generated) && generated.length > 0) {
    return generated;
  }
  const count = Number(area.totalSlots || 20);
  return Array.from({ length: count }, (_, idx) => {
    const num = idx + 1;
    const type = num % 10 === 0 ? "EV" : num % 13 === 0 ? "DISABLED" : num % 9 === 0 ? "BIKE" : "CAR";
    return { id: `${area.id}-${num}`, number: num, type, status: "FREE" };
  });
}

function syncAreasInPlace(areasList) {
  if (!Array.isArray(areasList) || areasList.length === 0) return;

  const syncedFrontendAreas = areasList.map((bArea) => {
    const existing = AREAS.find((a) => a.id === bArea.id);
    const bSlots = Array.isArray(bArea.slots) ? bArea.slots : [];

    _backendSlotsByArea[bArea.id] = bSlots.map((bs, idx) => ({
      id: bs.id || `${bArea.id}-${idx + 1}`,
      number: bs.slot_number || idx + 1,
      type: mapBackendType(bs.type),
      status: mapBackendStatus(bs.status),
    }));

    return {
      ...(existing || {}),
      id: bArea.id,
      name: bArea.name,
      address: bArea.address || existing?.address || "Karachi",
      totalSlots: bSlots.length || bArea.total_slots || existing?.totalSlots || 20,
      hourlyRate: bArea.hourly_rate || 100,
    };
  });

  // Mutate AREAS in-place so all Driver App pages immediately see newly added Admin areas
  AREAS.length = 0;
  AREAS.push(...syncedFrontendAreas);

  syncedFrontendAreas.forEach((fArea) => {
    const slots = buildSlotsForArea(fArea);
    slots.forEach((s) => {
      _slotBridge[s.id] = {
        backendAreaId: fArea.id,
        backendSlotId: s.id,
        backendStatus: s.status,
      };
    });
  });
}

export async function syncParkingWithBackend() {
  try {
    const [areas, settingsRes] = await Promise.all([
      fetchAreas(),
      fetch(`${API_BASE}/admin/settings/`)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ]);

    if (Array.isArray(areas) && areas.length > 0) {
      _backendAreas = areas;
      syncAreasInPlace(areas);
    }

    if (settingsRes?.settings) {
      const s = settingsRes.settings;
      const current = getLiveConfig();
      localStorage.setItem(
        LIVE_SETTINGS_KEY,
        JSON.stringify({
          ratePerHour: Number(s.ratePerHour ?? s.hourly_rate ?? current.ratePerHour),
          timeoutMinutes: Number(
            s.grace_period_mins ?? s.timeoutMinutes ?? current.timeoutMinutes
          ),
        })
      );
    }

    window.dispatchEvent(new Event("smartpark:synced"));
  } catch {
    // Graceful retry on next interval
  }
}

function ensureBackgroundSync() {
  if (_syncStarted || typeof window === "undefined") return;
  _syncStarted = true;
  syncParkingWithBackend();
  setInterval(syncParkingWithBackend, 5000);
}

// ===== SECTION: Storage Helpers =====
function readBookings() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
  } catch {
    return {};
  }
}

function writeBookings(bookings) {
  localStorage.setItem(STORE_KEY, JSON.stringify(bookings));
}

function readHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
  } catch {
    return [];
  }
}

function writeHistory(list) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
}

// ===== SECTION: Expired Reservations Cleanup =====
export function purgeExpired() {
  const bookings = readBookings();
  const now = Date.now();
  const expired = [];
  for (const [slotId, b] of Object.entries(bookings)) {
    if (b.state === "RESERVED" && b.expiresAt <= now) {
      expired.push(b);
      if (b.backendBookingId) {
        cancelBooking(b.backendBookingId).catch(() => {});
      }
      delete bookings[slotId];
    }
  }
  if (expired.length > 0) {
    writeBookings(bookings);
    syncParkingWithBackend();
  }
  return expired;
}

// ===== SECTION: Area Slots =====
export function getSlots(area, cnic) {
  ensureBackgroundSync();
  if (!area) return [];
  purgeExpired();
  const bookings = readBookings();

  return buildSlotsForArea(area).map((slot) => {
    const b = bookings[slot.id];
    if (b) {
      const mine = b.cnic === cnic;
      return { ...slot, status: b.state, mine, booking: mine ? b : null };
    }

    const bridge = _slotBridge[slot.id];
    if (bridge && bridge.backendStatus) {
      return { ...slot, status: bridge.backendStatus, mine: false, booking: null };
    }

    return slot;
  });
}

// ===== SECTION: Area Stats =====
export function getAreaStats(area) {
  const slots = getSlots(area, null);
  return {
    free: slots.filter((s) => s.status === "FREE").length,
    reserved: slots.filter((s) => s.status === "RESERVED").length,
    occupied: slots.filter((s) => s.status === "OCCUPIED").length,
  };
}

// ===== SECTION: Step 1: Reserve Slot =====
export function reserveSlot({ areaId, slotId, cnic, carNumber, vehicleType }) {
  purgeExpired();
  const bookings = readBookings();
  const area = AREAS.find((a) => a.id === areaId);
  const slot = area ? buildSlotsForArea(area).find((s) => s.id === slotId) : null;

  if (!slot) throw new Error("Slot not found");

  const bridge = _slotBridge[slotId];
  const liveStatus = bridge?.backendStatus || slot.status;

  if (bookings[slotId] || liveStatus !== "FREE") {
    throw new Error("This slot was just taken. Please choose another one.");
  }
  if (!canUseSlot(vehicleType, slot.type)) {
    throw new Error(
      `Only ${TYPE_LABEL[slot.type]} vehicles can park in this ${TYPE_LABEL[slot.type]} slot.`
    );
  }
  if (Object.values(bookings).some((b) => b.carNumber === carNumber)) {
    throw new Error(`Car ${carNumber} already has an active reservation or parking.`);
  }

  const { timeoutMinutes } = getLiveConfig();
  const now = Date.now();
  const record = {
    slotId,
    areaId,
    cnic,
    carNumber,
    vehicleType,
    state: "RESERVED",
    reservedAt: now,
    expiresAt: now + timeoutMinutes * 60 * 1000,
    backendBookingId: null,
  };
  bookings[slotId] = record;
  writeBookings(bookings);

  const storedUser = getStoredUser();
  createBooking({
    area_id: bridge?.backendAreaId || areaId,
    slot_id: bridge?.backendSlotId || slotId,
    user_id: storedUser?.id || "usr_driver_01",
    driver_name: storedUser?.name || `Driver (${cnic})`,
    vehicle_plate: carNumber,
    vehicle_type: vehicleType,
    status: "reserved",
    amount: 0,
    payment_method: "PENDING",
  })
    .then((res) => {
      if (res?.booking?.id) {
        const latest = readBookings();
        if (latest[slotId]) {
          latest[slotId].backendBookingId = res.booking.id;
          writeBookings(latest);
        }
      }
      syncParkingWithBackend();
    })
    .catch(() => {});

  return record;
}

// ===== SECTION: Step 2: Arrive & Park =====
export function confirmArrival({ slotId, cnic }) {
  purgeExpired();
  const bookings = readBookings();
  const b = bookings[slotId];

  if (!b || b.cnic !== cnic || b.state !== "RESERVED") {
    throw new Error("Your reservation has expired or was not found.");
  }
  b.state = "OCCUPIED";
  b.parkedAt = Date.now();
  writeBookings(bookings);

  if (b.backendBookingId) {
    const token = getAuthToken();
    fetch(`${API_BASE}/bookings/${b.backendBookingId}/`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ status: "active" }),
    })
      .then(() => syncParkingWithBackend())
      .catch(() => {});
  }

  return b;
}

// ===== SECTION: Cancel Reservation =====
export function cancelReservation({ slotId, cnic }) {
  const bookings = readBookings();
  const b = bookings[slotId];
  if (b && b.cnic === cnic && b.state === "RESERVED") {
    const backendId = b.backendBookingId;
    delete bookings[slotId];
    writeBookings(bookings);

    if (backendId) {
      cancelBooking(backendId)
        .then(() => syncParkingWithBackend())
        .catch(() => {});
    }
  }
}

// ===== SECTION: Pro-Rata Bill (Uses Live Admin Hourly Rate) =====
export function getBill({ slotId, cnic }) {
  const b = readBookings()[slotId];
  if (!b || b.cnic !== cnic || b.state !== "OCCUPIED") return null;

  const area = AREAS.find((a) => a.id === b.areaId);
  const slot = area ? buildSlotsForArea(area).find((s) => s.id === slotId) : null;
  const { ratePerHour } = getLiveConfig();

  const endTime = Date.now();
  const minutes = Math.max(1, Math.floor((endTime - b.parkedAt) / 60000));
  const amount = Math.round(((minutes * ratePerHour) / 60) * 100) / 100;

  return {
    slotId,
    areaName: area?.name || b.areaId,
    slotNumber: slot?.number || 1,
    carNumber: b.carNumber,
    vehicleType: b.vehicleType,
    startTime: b.parkedAt,
    endTime,
    minutes,
    ratePerHour,
    amount,
  };
}

// ===== SECTION: Complete Session & Send Exact Paid Amount to MongoDB =====
export function completeSession({ bill, cnic, txnId, method }) {
  const bookings = readBookings();
  const b = bookings[bill.slotId];

  if (!b || b.cnic !== cnic || b.state !== "OCCUPIED") {
    throw new Error("This parking session is already closed.");
  }
  const backendId = b.backendBookingId;
  const areaId = b.areaId;
  const carNumber = b.carNumber;
  const vehicleType = b.vehicleType;

  delete bookings[bill.slotId];
  writeBookings(bookings);

  const token = getAuthToken();
  const storedUser = getStoredUser();

  if (backendId) {
    fetch(`${API_BASE}/bookings/${backendId}/`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        status: "completed",
        amount: bill.amount,
        txn_id: txnId,
        payment_method: method,
        minutes: bill.minutes,
      }),
    })
      .then(() => syncParkingWithBackend())
      .catch(() => {});
  } else {
    createBooking({
      area_id: areaId,
      slot_id: bill.slotId,
      user_id: storedUser?.id || "usr_driver_01",
      driver_name: storedUser?.name || `Driver (${cnic})`,
      vehicle_plate: carNumber,
      vehicle_type: vehicleType,
      status: "completed",
      amount: bill.amount,
      txn_id: txnId,
      payment_method: method,
      minutes: bill.minutes,
    })
      .then(() => syncParkingWithBackend())
      .catch(() => {});
  }

  const record = { ...bill, cnic, txnId, method, paidAt: Date.now() };
  const history = readHistory();
  history.push(record);
  writeHistory(history);
  return record;
}

// ===== SECTION: History & Receipt =====
export function getHistory(cnic) {
  return readHistory().filter((r) => r.cnic === cnic).reverse();
}

export function getReceipt({ txnId, cnic }) {
  return readHistory().find((r) => r.txnId === txnId && r.cnic === cnic) || null;
}