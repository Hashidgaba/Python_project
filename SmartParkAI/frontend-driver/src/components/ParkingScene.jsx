// ============================================================
// FILE: src/components/ParkingScene.jsx
// 3D animated parking grid (React Three Fiber).
// Isometric view: rotate (drag), zoom (scroll), slot par click.
// ============================================================
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Html, Line } from "@react-three/drei";
import * as THREE from "three";
import { ENTRANCE, toWorld } from "../utils/gridLayout.js";

// ===== SECTION: Colours (theme.css ke status colours ke barabar) =====
const STATUS_COLOR = {
  FREE: "#22e58a",
  RESERVED: "#ff8a1f",
  OCCUPIED: "#e5284b",
};
const ACCENT_CYAN = "#22d3ee";
const SUGGEST_COLOR = "#22d3ee";
const MINE_COLOR = "#ffb020";

// ===== SECTION: Camera ko screen ke hisaab se fit karna =====
function CameraFit({ layout }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const span = layout.gridW + layout.gridH;
    camera.zoom = Math.min(
      size.width / (span * 0.8),
      size.height / (span * 0.5 + 2)
    );
    camera.updateProjectionMatrix();
    }, [layout.gridW, layout.gridH, size.width, size.height, camera]);
  return null;
}

// ===== SECTION: Occupied slot par chhoti si car =====
function Car({ color }) {
  return (
    <group position={[0, 0.08, 0]}>
      <mesh position={[0, 0.07, 0]}>
        <boxGeometry args={[0.5, 0.14, 0.78]} />
        <meshStandardMaterial color="#1a1f4a" emissive={color} emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[0, 0.19, -0.02]}>
        <boxGeometry args={[0.4, 0.1, 0.4]} />
        <meshStandardMaterial color="#10143a" emissive={color} emissiveIntensity={0.15} />
      </mesh>
    </group>
  );
}

// ===== SECTION: Ek parking slot =====
function Slot({ cell, layout, selected, suggested, onSelect }) {
  const { slot } = cell;
  const [wx, wz] = toWorld(layout, cell.x, cell.y);
  const color = slot.mine && slot.status === "OCCUPIED" ? MINE_COLOR : STATUS_COLOR[slot.status];

  const group = useRef();
  const material = useRef();
  const [hovered, setHovered] = useState(false);

  // Animation: free slots saans lete hain, reserved tez chamakte hain
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    let glow = 0.35;
    if (slot.status === "FREE") glow = 0.35 + Math.sin(t * 2 + cell.x + cell.y) * 0.15;
    if (slot.status === "RESERVED") glow = 0.55 + Math.sin(t * 4) * 0.3;
    if (hovered || selected) glow += 0.45;
    if (suggested) glow += 0.35 + Math.sin(t * 6) * 0.25;
    material.current.emissiveIntensity = glow;

    const lift = hovered || selected || suggested ? 0.14 : 0;
    group.current.position.y += (lift - group.current.position.y) * 0.2;
  });

  let label = `${slot.status} - SL ${slot.number}`;
  if (slot.mine) {
    label = slot.status === "OCCUPIED"
      ? `MY CAR - SL ${slot.number}`
      : `YOUR RESERVATION - SL ${slot.number}`;
  }
  if (suggested) label = `AI PICK - SL ${slot.number}`;

  return (
    <group ref={group} position={[wx, 0, wz]}>
      <mesh
        onClick={(e) => { e.stopPropagation(); onSelect(slot.id); }}
        onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = "pointer"; }}
        onPointerOut={() => { setHovered(false); document.body.style.cursor = "auto"; }}
      >
        <boxGeometry args={[0.82, 0.08, 0.9]} />
        <meshStandardMaterial
          ref={material}
          color={suggested ? SUGGEST_COLOR : color}
          emissive={suggested ? SUGGEST_COLOR : color}
          emissiveIntensity={0.4}
          roughness={0.4}
          metalness={0.2}
        />
      </mesh>

      {slot.status === "OCCUPIED" && <Car color={color} />}

            {(hovered || selected || suggested || slot.mine) && (
        <Html position={[0, 0.6, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
          <div className={`slot-tag ${suggested ? "slot-tag-ai" : ""}`}>
            {label} {slot.type !== "CAR" && <span>{slot.type}</span>}
          </div>
        </Html>
      )}
    </group>
  );
}

// ===== SECTION: Zameen, road aur neon lines =====
function Ground({ layout }) {
  const laneRows = [];
  for (let y = 0; y <= layout.maxLaneY; y += 3) laneRows.push(y);

  const [leftX, topZ] = toWorld(layout, -1, 0);
  const [, bottomZ] = toWorld(layout, -1, layout.maxLaneY);
  const laneLength = layout.cols; // lane ki lambai, beech world x=0 par

  return (
    <group>
      {/* Neeche ka bada plane */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.06, 0]}>
        <planeGeometry args={[layout.gridW + 3, layout.gridH + 3]} />
        <meshStandardMaterial color="#0b1030" />
      </mesh>
      <gridHelper
        args={[Math.max(layout.gridW, layout.gridH) + 3, Math.max(layout.gridW, layout.gridH) + 3, "#1b2670", "#131a4a"]}
        position={[0, -0.05, 0]}
      />

      {/* Lane rows (neon cyan lines) */}
      {laneRows.map((y) => {
        const [, wz] = toWorld(layout, 0, y);
        return (
          <mesh key={y} position={[0, -0.03, wz]}>
            <boxGeometry args={[laneLength + 0.2, 0.01, 0.07]} />
            <meshBasicMaterial color={ACCENT_CYAN} transparent opacity={0.65} />
          </mesh>
        );
      })}

      {/* Left connector road */}
      <mesh position={[leftX, -0.03, (topZ + bottomZ) / 2]}>
        <boxGeometry args={[0.07, 0.01, Math.abs(bottomZ - topZ) + 0.2]} />
        <meshBasicMaterial color={ACCENT_CYAN} transparent opacity={0.65} />
      </mesh>
    </group>
  );
}

// ===== SECTION: Entrance ka bobbing arrow =====
function Entrance({ layout }) {
  const ref = useRef();
  const [wx, wz] = toWorld(layout, ENTRANCE.x, ENTRANCE.y);
  useFrame(({ clock }) => {
    ref.current.position.x = wx - 0.9 + Math.sin(clock.getElapsedTime() * 3) * 0.12;
  });
  return (
    <group>
      <mesh ref={ref} position={[wx - 0.9, 0.15, wz]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.22, 0.55, 16]} />
        <meshStandardMaterial color={ACCENT_CYAN} emissive={ACCENT_CYAN} emissiveIntensity={1} />
      </mesh>
      <Html position={[wx - 1.1, 0.5, wz]} center style={{ pointerEvents: "none" }}>
        <div className="slot-tag">ENTRANCE</div>
      </Html>
    </group>
  );
}

// ===== SECTION: A* ka raasta (chalti hui dotted line + glow ball) =====
function RoutePath({ layout, path }) {
  const lineRef = useRef();
  const ballRef = useRef();

  const points = useMemo(
    () => path.map((c) => {
      const [wx, wz] = toWorld(layout, c.x, c.y);
      return [wx, 0.12, wz];
    }),
    [layout, path]
  );

  const curve = useMemo(() => {
    const cp = new THREE.CurvePath();
    for (let i = 0; i < points.length - 1; i++) {
      cp.add(new THREE.LineCurve3(new THREE.Vector3(...points[i]), new THREE.Vector3(...points[i + 1])));
    }
    return cp;
  }, [points]);

  useFrame(({ clock }, delta) => {
    if (lineRef.current?.material) lineRef.current.material.dashOffset -= delta * 0.8;
    if (ballRef.current && points.length > 1) {
      ballRef.current.position.copy(curve.getPointAt((clock.getElapsedTime() * 0.3) % 1));
    }
  });

  if (points.length < 2) return null;

  return (
    <group>
      <Line ref={lineRef} points={points} color={SUGGEST_COLOR} lineWidth={3} dashed dashSize={0.3} gapSize={0.2} />
      <mesh ref={ballRef}>
        <sphereGeometry args={[0.13, 16, 16]} />
        <meshStandardMaterial color="#ffffff" emissive={SUGGEST_COLOR} emissiveIntensity={2} />
      </mesh>
    </group>
  );
}

// ===== SECTION: Poora scene =====
export default function ParkingScene({ layout, selectedId, suggestion, showPath, onSelect }) {
  return (
    <Canvas
      orthographic
      camera={{ position: [18, 16, 18], zoom: 40, near: -100, far: 200 }}
      dpr={[1, 2]}
      onPointerMissed={() => onSelect(null)}
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[10, 20, 10]} intensity={1} />
      <CameraFit layout={layout} />


      <Ground layout={layout} />
      <Entrance layout={layout} />

      {layout.slotCells.map((cell) => (
        <Slot
          key={cell.slot.id}
          cell={cell}
          layout={layout}
          selected={cell.slot.id === selectedId}
          suggested={!!suggestion && suggestion.slot.id === cell.slot.id}
          onSelect={onSelect}
        />
      ))}

      {suggestion && showPath && <RoutePath layout={layout} path={suggestion.path} />}

      <OrbitControls
        enablePan={false}
        zoomSpeed={0.7}
        minPolarAngle={0.5}
        maxPolarAngle={1.25}
      />
    </Canvas>
  );
}