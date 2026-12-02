// ============================================================
// FILE: src/data/mockAreas.js
// MOCK data (backend aane tak). Step 8 me API se replace hoga.
// ============================================================

// ===== SECTION: 5 Karachi areas (name aur total slots yahan badlo) =====
export const AREAS = [
  { id: "saddar", name: "Saddar Parking Plaza", totalSlots: 50 },
  { id: "gulshan", name: "Gulshan Civic Center", totalSlots: 30 },
  { id: "dolmen", name: "Dolmen Mall Clifton", totalSlots: 40 },
  { id: "nazimabad", name: "North Nazimabad", totalSlots: 45 },
  { id: "fbarea", name: "FB Area Block 6", totalSlots: 35 },
];

// ===== SECTION: Fake slots banana (Step 3 ka 3D grid bhi yahi use karega) =====
export function generateSlots(area) {
  const seed = AREAS.findIndex((a) => a.id === area.id);
  return Array.from({ length: area.totalSlots }, (_, k) => {
    const i = k + 1;
    const n = (i * 7 + seed * 5) % 10;
    const status = n < 3 ? "OCCUPIED" : n === 3 ? "RESERVED" : "FREE";

    let type = "CAR";
    if (i % 10 === 0) type = "EV";
    else if (i % 13 === 0) type = "DISABLED";
    else if (i % 9 === 0) type = "BIKE";

    return { id: `${area.id}-${i}`, number: i, type, status };
  });
}

// ===== SECTION: Area ke counts (free / reserved / occupied) =====
export function getAreaStats(area) {
  const slots = generateSlots(area);
  return {
    free: slots.filter((s) => s.status === "FREE").length,
    reserved: slots.filter((s) => s.status === "RESERVED").length,
    occupied: slots.filter((s) => s.status === "OCCUPIED").length,
  };
}