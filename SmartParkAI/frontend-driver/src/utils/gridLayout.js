// ============================================================
// FILE: src/utils/gridLayout.js
// Parking area ka naksha (map). Slots ko grid cells par rakhta hai
// aur batata hai kaun si cell road (lane) hai.
//
// Naksha aisa hai (x = column, y = row):
//   y=0  : lane (entrance yahan, x=-1 par)
//   y=1,2: slot rows
//   y=3  : lane
//   y=4,5: slot rows
//   y=6  : lane ... aur isi tarah
// x = -1 par ek seedhi road hai jo saari lanes ko jorti hai.
// ============================================================

// ===== SECTION: Settings =====
export const COLS = 10;          // ek row me kitne slots
export const METERS_PER_CELL = 3; // ek cell = 3 meter (distance dikhane ke liye)
export const ENTRANCE = { x: -1, y: 0 };

// ===== SECTION: Layout banana =====
export function buildLayout(slots) {
  const slotCells = slots.map((slot, index) => {
    const row = Math.floor(index / COLS);
    const col = index % COLS;
    const pair = Math.floor(row / 2);
    const y = pair * 3 + 1 + (row % 2);
    return { slot, x: col, y };
  });

  const maxSlotY = Math.max(...slotCells.map((c) => c.y));
  const maxLaneY = Math.floor((maxSlotY + 1) / 3) * 3;

  return {
    cols: COLS,
    slotCells,
    maxLaneY,
    gridW: COLS + 1,       // x: -1 se COLS-1 tak
    gridH: maxLaneY + 1,
  };
}

// ===== SECTION: Kya ye cell road hai? =====
export function isLane(layout, x, y) {
  if (y < 0 || y > layout.maxLaneY) return false;
  if (x === -1) return true;                       // left connector road
  return y % 3 === 0 && x >= 0 && x <= layout.cols - 1; // lane rows
}

// ===== SECTION: Cell ko 3D world position me badalna =====
// Poora map screen ke beech me rakhne ke liye offset lagta hai.
export function toWorld(layout, x, y) {
  return [x - (layout.cols - 2) / 2, y - layout.maxLaneY / 2];
}