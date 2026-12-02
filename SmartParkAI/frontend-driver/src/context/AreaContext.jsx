// ============================================================
// FILE: src/context/AreaContext.jsx
// Selected parking area poori driver app me share karta hai
// (header ka dropdown aur 3D grid dono isi se chalenge)
// ============================================================
import { createContext, useContext, useState } from "react";
import { AREAS } from "../data/mockAreas.js";

const AreaContext = createContext(null);

export function AreaProvider({ children }) {
  const [selectedAreaId, setSelectedAreaId] = useState(AREAS[0].id);
  return (
    <AreaContext.Provider value={{ selectedAreaId, setSelectedAreaId }}>
      {children}
    </AreaContext.Provider>
  );
}

export function useArea() {
  return useContext(AreaContext);
}