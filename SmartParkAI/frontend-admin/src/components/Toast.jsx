// ============================================================
// FILE: src/components/Toast.jsx
// Auto-dismiss notification banner
// ============================================================
import { useEffect, useRef } from "react";

export default function Toast({ toast, onClose }) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => closeRef.current(), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;

  return (
    <div className={`toast toast-${toast.type}`} onClick={onClose}>
      {toast.text}
    </div>
  );
}