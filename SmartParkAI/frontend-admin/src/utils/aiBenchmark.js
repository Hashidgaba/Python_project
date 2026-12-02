// ============================================================
// FILE: src/utils/aiBenchmark.js
// AI Pathfinding Comparison Engine: A* vs Dijkstra vs BFS
// Driver app ke exact 2D grid layout par teeno algorithms chala kar
// Explored Cells, Path Steps, Distance (m) aur Time (ms) nikalta hai.
// ============================================================

const COLS = 10;
const METERS_PER_CELL = 3;
const ENTRANCE = { x: -1, y: 0 };
const DIRECTIONS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const SLOT_PREFERENCE = {
  CAR: ["CAR"],
  BIKE: ["BIKE", "CAR"],
  EV: ["EV", "CAR"],
  DISABLED: ["DISABLED", "CAR"],
};

const keyOf = (x, y) => `${x},${y}`;

export function buildGridFromSlots(slots) {
  const slotCells = slots.map((slot, index) => {
    const row = Math.floor(index / COLS);
    const col = index % COLS;
    const pair = Math.floor(row / 2);
    const y = pair * 3 + 1 + (row % 2);
    return { slot, x: col, y };
  });

  const maxSlotY = slotCells.length > 0 ? Math.max(...slotCells.map((c) => c.y)) : 2;
  const maxLaneY = Math.floor((maxSlotY + 1) / 3) * 3;

  return { cols: COLS, slotCells, maxLaneY };
}

function isLane(layout, x, y) {
  if (y < 0 || y > layout.maxLaneY) return false;
  if (x === -1) return true;
  return y % 3 === 0 && x >= 0 && x <= layout.cols - 1;
}

function runSingleAlgorithm(algoName, layout, goalCells) {
  const goalMap = new Map(goalCells.map((g) => [keyOf(g.x, g.y), g]));
  const heuristic = (x, y) =>
    Math.min(...goalCells.map((g) => Math.abs(g.x - x) + Math.abs(g.y - y)));

  const t0 = performance.now();

  const start = {
    x: ENTRANCE.x,
    y: ENTRANCE.y,
    g: 0,
    f: algoName === "ASTAR" ? heuristic(ENTRANCE.x, ENTRANCE.y) : 0,
    parent: null,
  };

  const open = [start];
  const visited = new Map([[keyOf(start.x, start.y), 0]]);
  let expanded = 0;

  while (open.length > 0) {
    if (algoName !== "BFS") {
      open.sort((a, b) => a.f - b.f);
    }
    const current = open.shift();
    expanded++;

    const foundGoal = goalMap.get(keyOf(current.x, current.y));
    if (foundGoal) {
      const t1 = performance.now();
      return {
        algorithm: algoName,
        slotNumber: foundGoal.slot.number,
        slotType: foundGoal.slot.type,
        steps: current.g,
        meters: current.g * METERS_PER_CELL,
        expandedCells: expanded,
        timeMs: Number(Math.max(0.01, t1 - t0).toFixed(3)),
      };
    }

    for (const [dx, dy] of DIRECTIONS) {
      const nx = current.x + dx;
      const ny = current.y + dy;
      const nKey = keyOf(nx, ny);

      if (!isLane(layout, nx, ny) && !goalMap.has(nKey)) continue;

      const g = current.g + 1;
      if (visited.has(nKey) && visited.get(nKey) <= g) continue;
      visited.set(nKey, g);

      const h = algoName === "ASTAR" ? heuristic(nx, ny) : 0;
      open.push({ x: nx, y: ny, g, f: g + h, parent: current });
    }
  }

  return null;
}

export function comparePathfindingAlgorithms(slots, vehicleType = "CAR") {
  const layout = buildGridFromSlots(slots);
  const preferences = SLOT_PREFERENCE[vehicleType] || ["CAR"];

  let targetGoals = [];
  let matchedType = preferences[0];

  for (const type of preferences) {
    const freeOfType = layout.slotCells.filter(
      (c) => c.slot.status === "FREE" && c.slot.type === type
    );
    if (freeOfType.length > 0) {
      targetGoals = freeOfType;
      matchedType = type;
      break;
    }
  }

  if (targetGoals.length === 0) {
    return { error: "No compatible free slots available in this area to run benchmark." };
  }

  const astar = runSingleAlgorithm("ASTAR", layout, targetGoals);
  const dijkstra = runSingleAlgorithm("DIJKSTRA", layout, targetGoals);
  const bfs = runSingleAlgorithm("BFS", layout, targetGoals);

  const efficiencyGain =
    dijkstra && astar && dijkstra.expandedCells > 0
      ? Math.round(((dijkstra.expandedCells - astar.expandedCells) / dijkstra.expandedCells) * 100)
      : 0;

  return {
    matchedType,
    fellBack: matchedType !== preferences[0],
    freeCandidates: targetGoals.length,
    results: [
      { ...astar, label: "A* Search (Heuristic)", badge: "Optimal & Fastest" },
      { ...dijkstra, label: "Dijkstra's Algorithm", badge: "Uninformed Cost" },
      { ...bfs, label: "Breadth-First Search (BFS)", badge: "Layer-by-Layer" },
    ],
    efficiencyGain,
  };
}