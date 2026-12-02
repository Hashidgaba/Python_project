// ============================================================
// FILE: src/data/mockForecast.js
// MOCK AI prediction (fake numbers, har area ke liye fixed).
// Step 10 me asli ML model (scikit-learn) ki prediction aayegi.
// ============================================================
import { AREAS } from "./mockAreas.js";

export function getForecast(area, stats) {
  const seed = AREAS.findIndex((a) => a.id === area.id);

  // Agle ghante me kitne slots free rehne ki umeed (%)
  const freeNow = Math.round((stats.free / area.totalSlots) * 100);
  const shift = [-6, 4, -3, 7, -1][seed % 5];
  const availability = Math.max(5, Math.min(95, freeNow + shift));

  // Rush ke do waqt
  const peaks = [
    { label: "12 PM - 2 PM", pct: 58 + seed * 3, level: "Medium" },
    { label: "5 PM - 7 PM", pct: 82 + seed * 2, level: "High" },
  ];

  return { availability, peaks };
}