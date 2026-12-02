// ============================================================
// FILE: src/utils/astar.js
// A* SEARCH (AI feature #1: Smart Slot Allocation)
//
// Idea: entrance se start karo, har step ka asli cost (g) aur
// goal tak ka andaza (h = Manhattan distance) jodo (f = g + h),
// aur hamesha sabse kam f wali cell pehle explore karo.
// Is tarah sabse nazdeek free slot jaldi mil jata hai.
//
// Abhi ye browser me chalta hai (mock). Step 10 me wahi logic
// Python backend me jayega.
// ============================================================
import { ENTRANCE, METERS_PER_CELL, isLane } from "./gridLayout.js";

// ===== SECTION: Vehicle type ke hisaab se kaun se slots chalenge =====
// Pehle wala type preferred hai, baad wala fallback.
const SLOT_PREFERENCE = {
  CAR: ["CAR"],
  BIKE: ["BIKE", "CAR"],
  EV: ["EV", "CAR"],
  DISABLED: ["DISABLED", "CAR"],
};

const DIRECTIONS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const keyOf = (x, y) => `${x},${y}`;

// ===== SECTION: Core A* (goals me se kisi ek tak sabse chhota raasta) =====
function aStar(layout, goalCells) {
  const goalMap = new Map(goalCells.map((g) => [keyOf(g.x, g.y), g]));

  // Heuristic: sabse nazdeek goal tak seedhi (Manhattan) doori
  const heuristic = (x, y) =>
    Math.min(...goalCells.map((g) => Math.abs(g.x - x) + Math.abs(g.y - y)));

  const start = {
    x: ENTRANCE.x, y: ENTRANCE.y, g: 0,
    f: heuristic(ENTRANCE.x, ENTRANCE.y), parent: null,
  };
  const open = [start];
  const bestCost = new Map([[keyOf(start.x, start.y), 0]]);
  let expanded = 0;

  while (open.length > 0) {
    open.sort((a, b) => a.f - b.f);
    const current = open.shift();
    expanded++;

    // Goal mil gaya?
    const goal = goalMap.get(keyOf(current.x, current.y));
    if (goal) {
      const path = [];
      for (let n = current; n; n = n.parent) path.unshift({ x: n.x, y: n.y });
      return { goal, path, steps: current.g, expanded };
    }

    // Neighbours dekho
    for (const [dx, dy] of DIRECTIONS) {
      const nx = current.x + dx;
      const ny = current.y + dy;
      const nKey = keyOf(nx, ny);

      // Sirf road par chal sakte hain, ya goal slot me ghus sakte hain
      if (!isLane(layout, nx, ny) && !goalMap.has(nKey)) continue;

      const g = current.g + 1;
      if (bestCost.has(nKey) && bestCost.get(nKey) <= g) continue;
      bestCost.set(nKey, g);
      open.push({ x: nx, y: ny, g, f: g + heuristic(nx, ny), parent: current });
    }
  }
  return null; // koi raasta nahi
}

// ===== SECTION: Public 1: nearest free slot (vehicle type ke saath) =====
export function findNearestSlot(layout, vehicleType) {
  const types = SLOT_PREFERENCE[vehicleType] || ["CAR"];

  for (const type of types) {
    const goals = layout.slotCells.filter(
      (c) => c.slot.status === "FREE" && c.slot.type === type
    );
    if (goals.length === 0) continue;

    const result = aStar(layout, goals);
    if (result) {
      return {
        slot: result.goal.slot,
        cell: result.goal,
        path: result.path,
        meters: result.steps * METERS_PER_CELL,
        expanded: result.expanded,
        slotType: type,
        fellBack: type !== types[0], // preferred type nahi mila
      };
    }
  }
  return null; // koi compatible slot free nahi
}

// ===== SECTION: Public 2: kisi bhi ek slot tak doori =====
export function distanceToSlot(layout, cell) {
  const result = aStar(layout, [cell]);
  return result ? result.steps * METERS_PER_CELL : null;
}