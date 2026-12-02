// ============================================================
// FILE: src/components/FlowBar.jsx
// Neeche wali bar: vehicle type chunna + 3-step flow dikhana
//   Step 1 Reserve -> Step 2 Arrive & Park -> Step 3 Pay & Exit
// Abhi sirf dikhawa hai. Step 4 me reserve/park/pay asli kaam karenge
// aur "activeStep" asli booking se aayega.
// ============================================================

// ===== SECTION: Vehicle types (value backend me bhi yahi jayegi) =====
export const VEHICLE_TYPES = [
  { value: "CAR", label: "Car" },
  { value: "BIKE", label: "Bike" },
  { value: "EV", label: "EV" },
  { value: "DISABLED", label: "Special needs" },
];

// ===== SECTION: 3 steps =====
const STEPS = [
  { n: 1, title: "RESERVE", text: "Pick a slot" },
  { n: 2, title: "ARRIVE & PARK", text: "Confirm arrival" },
  { n: 3, title: "PAY & EXIT", text: "Pay the bill" },
];

export default function FlowBar({ vehicleType, onVehicleChange, activeStep = 1 }) {
  return (
    <div className="flow-bar">
      {/* ===== SECTION: Vehicle type ===== */}
      <div className="flow-vehicle">
        <small>Vehicle type</small>
        <div className="seg">
          {VEHICLE_TYPES.map((v) => (
            <button
              key={v.value}
              className={vehicleType === v.value ? "on" : ""}
              onClick={() => onVehicleChange(v.value)}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* ===== SECTION: Steps ===== */}
      <div className="flow-steps">
        {STEPS.map((s) => (
          <div
            key={s.n}
            className={`flow-step step-${s.n} ${activeStep === s.n ? "active" : ""}`}
          >
            <span className="flow-badge">Step {s.n}</span>
            <b>{s.title}</b>
            <small>{s.text}</small>
          </div>
        ))}
      </div>
    </div>
  );
}