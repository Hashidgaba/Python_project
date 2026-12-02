// ============================================================
// FILE: src/pages/AreasManager.jsx
// Add/Edit/Delete Parking Areas + Individual Slot Type Configurator
// ============================================================
import { useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  SlidersHorizontal,
  X,
  MapPin,
} from "lucide-react";
import {
  getAdminAreas,
  createAdminArea,
  updateAdminArea,
  deleteAdminArea,
  updateSlotType,
  SLOT_TYPES,
  TYPE_LABEL,
} from "../services/adminDataService.js";
import { validateAreaForm } from "../utils/validators.js";
import Toast from "../components/Toast.jsx";

export default function AreasManager() {
  const [areas, setAreas] = useState(() => getAdminAreas());
  const [expandedAreaId, setExpandedAreaId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingArea, setEditingArea] = useState(null);

  const [name, setName] = useState("");
  const [totalSlots, setTotalSlots] = useState(30);
  const [formErrors, setFormErrors] = useState({});
  const [toast, setToast] = useState(null);

  const reload = () => setAreas(getAdminAreas());

  function openCreateModal() {
    setEditingArea(null);
    setName("");
    setTotalSlots(30);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEditModal(area) {
    setEditingArea(area);
    setName(area.name);
    setTotalSlots(area.totalSlots);
    setFormErrors({});
    setModalOpen(true);
  }

  function handleSaveArea(e) {
    e.preventDefault();
    const errs = validateAreaForm(
      { name, totalSlots: Number(totalSlots) },
      areas,
      editingArea?.id || null
    );
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    try {
      if (editingArea) {
        updateAdminArea(editingArea.id, { name, totalSlots: Number(totalSlots) });
        setToast({ type: "success", text: `Updated "${name.trim()}".` });
      } else {
        createAdminArea({ name, totalSlots: Number(totalSlots) });
        setToast({ type: "success", text: `Added parking area "${name.trim()}".` });
      }
      setModalOpen(false);
      reload();
    } catch (err) {
      setFormErrors({ name: err.message });
    }
  }

  function handleDeleteArea(area) {
    if (!window.confirm(`Delete "${area.name}"? This action cannot be undone.`)) {
      return;
    }
    try {
      deleteAdminArea(area.id);
      if (expandedAreaId === area.id) setExpandedAreaId(null);
      reload();
      setToast({ type: "success", text: `"${area.name}" deleted.` });
    } catch (err) {
      setToast({ type: "error", text: err.message });
    }
  }

  function handleSlotTypeChange(areaId, slotId, newType) {
    try {
      updateSlotType(areaId, slotId, newType);
      reload();
      setToast({
        type: "success",
        text: `Slot updated to ${TYPE_LABEL[newType]}.`,
      });
    } catch (err) {
      setToast({ type: "error", text: err.message });
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Areas & Slots Management</h1>
          <p>Add parking plazas, adjust capacity, and assign Car/Bike/EV/Special slots</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={18} /> Add New Area
        </button>
      </div>

      {/* Areas List */}
      <div style={{ display: "grid", gap: 18 }}>
        {areas.map((area) => {
          const isExpanded = expandedAreaId === area.id;

          return (
            <div key={area.id} className="card">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 14,
                }}
              >
                <div className="area-top">
                  <div className="area-icon">
                    <MapPin size={20} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: 18 }}>{area.name}</h3>
                    <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
                      Total: <b>{area.totalSlots}</b> • Free:{" "}
                      <b style={{ color: "var(--status-free)" }}>{area.stats.free}</b> •
                      Reserved:{" "}
                      <b style={{ color: "var(--status-reserved)" }}>
                        {area.stats.reserved}
                      </b>{" "}
                      • Occupied:{" "}
                      <b style={{ color: "var(--status-occupied)" }}>
                        {area.stats.occupied}
                      </b>
                    </p>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() =>
                      setExpandedAreaId(isExpanded ? null : area.id)
                    }
                  >
                    <SlidersHorizontal size={15} />
                    {isExpanded ? "Hide Slots" : "Configure Slots"}
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => openEditModal(area)}
                  >
                    <Pencil size={15} /> Edit
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDeleteArea(area)}
                  >
                    <Trash2 size={15} /> Delete
                  </button>
                </div>
              </div>

              {/* Expandable Individual Slot Type Configurator */}
              {isExpanded && (
                <div
                  style={{
                    marginTop: 18,
                    paddingTop: 16,
                    borderTop: "1px solid var(--border)",
                  }}
                >
                  <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
                    Click dropdown on any <b>FREE</b> slot to change its allowed vehicle
                    category. Busy slots are locked automatically.
                  </p>

                  <div className="slot-chip-grid">
                    {area.slots.map((slot) => (
                      <div key={slot.id} className={`slot-chip ${slot.status}`}>
                        <div className="slot-chip-top">
                          <span>SL #{slot.number}</span>
                          <span
                            style={{
                              fontSize: 10,
                              color:
                                slot.status === "FREE"
                                  ? "var(--status-free)"
                                  : slot.status === "RESERVED"
                                  ? "var(--status-reserved)"
                                  : "var(--status-occupied)",
                            }}
                          >
                            {slot.status}
                          </span>
                        </div>

                        <select
                          value={slot.type}
                          disabled={slot.status !== "FREE"}
                          onChange={(e) =>
                            handleSlotTypeChange(area.id, slot.id, e.target.value)
                          }
                        >
                          {SLOT_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {TYPE_LABEL[t]}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add / Edit Area Modal */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <form
            className="modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveArea}
            noValidate
          >
            <div className="modal-head">
              <h2>{editingArea ? "Edit Parking Area" : "Add Parking Area"}</h2>
              <button
                type="button"
                className="icon-btn"
                style={{ width: 32, height: 32 }}
                onClick={() => setModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="field">
              <label>Parking Area Name</label>
              <input
                className={`input ${formErrors.name ? "input-error" : ""}`}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Tariq Road Commercial Plaza"
                autoFocus
              />
              {formErrors.name && (
                <div className="field-error">{formErrors.name}</div>
              )}
            </div>

            <div className="field">
              <label>Total Parking Slots (5 – 120)</label>
              <input
                type="number"
                className={`input ${formErrors.totalSlots ? "input-error" : ""}`}
                value={totalSlots}
                min={5}
                max={120}
                onChange={(e) => setTotalSlots(e.target.value)}
              />
              {formErrors.totalSlots && (
                <div className="field-error">{formErrors.totalSlots}</div>
              )}
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </button>
              <button className="btn btn-primary">
                {editingArea ? "Save Changes" : "Create Area"}
              </button>
            </div>
          </form>
        </div>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}