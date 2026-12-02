// ============================================================
// FILE: src/pages/Parking.jsx
// 3D Parking page: grid + AI Assistant + slot card + reserve/park flow
// ============================================================
import { useEffect, useMemo, useState } from "react";
import { AREAS } from "../data/mockAreas.js";
import { getForecast } from "../data/mockForecast.js";
import { useArea } from "../context/AreaContext.jsx";
import { buildLayout } from "../utils/gridLayout.js";
import { findNearestSlot, distanceToSlot } from "../utils/astar.js";
import { getCurrentDriver } from "../services/authService.js";
import {
  getSlots, purgeExpired, reserveSlot, confirmArrival, cancelReservation,
} from "../services/parkingService.js";
import { RATE_PER_HOUR, RESERVATION_TIMEOUT_MIN } from "../config.js";
import ParkingScene from "../components/ParkingScene.jsx";
import AiAssistant from "../components/AiAssistant.jsx";
import FlowBar from "../components/FlowBar.jsx";
import SlotInfoCard from "../components/SlotInfoCard.jsx";
import ReserveModal from "../components/ReserveModal.jsx";
import Toast from "../components/Toast.jsx";
import "../styles/parking.css";
import "../styles/booking.css";
import { useNavigate } from "react-router-dom";

export default function Parking() {
  const { selectedAreaId } = useArea();
  const area = AREAS.find((a) => a.id === selectedAreaId);
  const driver = getCurrentDriver();
    const navigate = useNavigate();

  // ===== SECTION: State =====
  const [version, setVersion] = useState(0);       // badalne par slots dobara load hote hain
  const [now, setNow] = useState(Date.now());      // har second (countdown ke liye)
  const [vehicleType, setVehicleType] = useState("CAR");
  const [selectedId, setSelectedId] = useState(null);
  const [showPath, setShowPath] = useState(true);
  const [reserveFor, setReserveFor] = useState(null); // reserve popup ke liye cell
  const [toast, setToast] = useState(null);

  const refresh = () => setVersion((v) => v + 1);

  // ===== SECTION: Har second: clock + expired reservations check =====
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
      const expired = purgeExpired();
      if (expired.length > 0) {
        refresh();
        const mine = expired.find((b) => b.cnic === driver.cnic);
        if (mine) {
          setToast({
            type: "error",
            text: `Reservation for ${mine.carNumber} expired. The slot is free again.`,
          });
        }
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [driver.cnic]);

  useEffect(() => setSelectedId(null), [area.id]);

  // ===== SECTION: Data (slots badalte hi sab dobara banta hai) =====
  const slots = useMemo(() => getSlots(area, driver.cnic), [area, version, driver.cnic]);
  const layout = useMemo(() => buildLayout(slots), [slots]);
  const stats = useMemo(() => ({
    free: slots.filter((s) => s.status === "FREE").length,
    reserved: slots.filter((s) => s.status === "RESERVED").length,
    occupied: slots.filter((s) => s.status === "OCCUPIED").length,
  }), [slots]);
  const forecast = useMemo(() => getForecast(area, stats), [area, stats]);

  // ===== SECTION: AI: A* se nearest slot (booking badalne par khud update) =====
  const suggestion = useMemo(
    () => findNearestSlot(layout, vehicleType),
    [layout, vehicleType]
  );

  // ===== SECTION: Selected slot =====
  const selectedCell = layout.slotCells.find((c) => c.slot.id === selectedId) || null;
  const selectedMeters = useMemo(
    () => (selectedCell && selectedCell.slot.status === "FREE" ? distanceToSlot(layout, selectedCell) : null),
    [layout, selectedCell]
  );

  // ===== SECTION: 3-step bar ki halat (meri booking ke hisaab se) =====
  const mine = slots.filter((s) => s.mine);
  const activeStep = mine.some((s) => s.status === "OCCUPIED") ? 3
    : mine.some((s) => s.status === "RESERVED") ? 2 : 1;

  // ===== SECTION: Step 1: Reserve =====
  function handleReserve(carNumber, vType) {
    const cell = reserveFor;
    try {
      reserveSlot({
        areaId: area.id, slotId: cell.slot.id, cnic: driver.cnic,
        carNumber, vehicleType: vType,
      });
    } catch (err) {
      refresh();      // koi aur le gaya ho to naya status dikhao
      throw err;      // modal me error dikhega
    }
    setReserveFor(null);
    setSelectedId(cell.slot.id);
    refresh();
    setToast({
      type: "success",
      text: `Slot ${cell.slot.number} reserved. Park within ${RESERVATION_TIMEOUT_MIN} minute.`,
    });
  }

  // ===== SECTION: Step 2: Arrive & Park =====
  function handleArrive() {
    try {
      confirmArrival({ slotId: selectedCell.slot.id, cnic: driver.cnic });
      setToast({ type: "success", text: `Car parked. Billing started at Rs. ${RATE_PER_HOUR}/hr.` });
    } catch (err) {
      setToast({ type: "error", text: err.message });
    }
    refresh();
  }

  // ===== SECTION: Reservation cancel =====
  function handleCancel() {
    cancelReservation({ slotId: selectedCell.slot.id, cnic: driver.cnic });
    setToast({ type: "success", text: "Reservation cancelled." });
    refresh();
  }

  return (
    <div>
      {/* ===== SECTION: Page heading ===== */}
      <div className="page-head">
        <h1>3D Parking Grid</h1>
        <p>{area.name} - {stats.free} free, {stats.reserved} reserved, {stats.occupied} occupied</p>
      </div>

      <div className="grid3d">
        {/* ===== SECTION: 3D canvas ===== */}
        <div className="grid3d-canvas">
          <ParkingScene
            layout={layout}
            selectedId={selectedId}
            suggestion={suggestion}
            showPath={showPath}
            onSelect={setSelectedId}
          />
        </div>

        {/* ===== SECTION: Legend (top-left) ===== */}
        <div className="legend">
          <span><i style={{ background: "var(--status-free)" }} /> Free</span>
          <span><i style={{ background: "var(--status-reserved)" }} /> Reserved</span>
          <span><i style={{ background: "var(--status-occupied)" }} /> Occupied</span>
          <span><i style={{ background: "var(--status-mine)" }} /> My car</span>
          <span><i style={{ background: "var(--accent-cyan)" }} /> AI pick</span>
        </div>
        <div className="hint3d">Drag to rotate - Scroll to zoom - Click a slot</div>

        {/* ===== SECTION: Slot card (top-right) ===== */}
        {selectedCell && (
          <SlotInfoCard
            cell={selectedCell}
            meters={selectedMeters}
            now={now}
            onClose={() => setSelectedId(null)}
            onReserve={() => setReserveFor(selectedCell)}
            onArrive={handleArrive}
            onCancel={handleCancel}
                        onExit={() => navigate(`/checkout/${selectedCell.slot.id}`)}
          />
        )}

        {/* ===== SECTION: AI Assistant (bottom-left) ===== */}
        <AiAssistant
          forecast={forecast}
          suggestion={suggestion}
          vehicleType={vehicleType}
          showPath={showPath}
          onTogglePath={() => setShowPath(!showPath)}
          onSelectSuggested={() => suggestion && setSelectedId(suggestion.slot.id)}
        />
      </div>

      {/* ===== SECTION: Vehicle type + 3-step bar ===== */}
      <FlowBar vehicleType={vehicleType} onVehicleChange={setVehicleType} activeStep={activeStep} />

      {/* ===== SECTION: Reserve popup + toast ===== */}
      {reserveFor && (
        <ReserveModal
          cell={reserveFor}
          defaultVehicleType={vehicleType}
          onClose={() => setReserveFor(null)}
          onConfirm={handleReserve}
        />
      )}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}