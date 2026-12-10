import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

// ---------------------------------------------------------------------------
// 3D hero for the Swasthgram landing page ONLY.
// Lightweight, procedural shapes (no downloaded models/textures):
// a pulsing heart, a medical cross, a shield, two pills and soft dots,
// with slow rotation + mouse parallax on a transparent canvas so the
// site's existing green gradient shows through.
// ---------------------------------------------------------------------------

// Classic heart outline (three.js heart example shape).
function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(0.5, 0.5);
  s.bezierCurveTo(0.5, 0.5, 0.4, 0, 0, 0);
  s.bezierCurveTo(-0.6, 0, -0.6, 0.7, -0.6, 0.7);
  s.bezierCurveTo(-0.6, 1.1, -0.3, 1.54, 0.5, 1.9);
  s.bezierCurveTo(1.2, 1.54, 1.6, 1.1, 1.6, 0.7);
  s.bezierCurveTo(1.6, 0.7, 1.6, 0, 1, 0);
  s.bezierCurveTo(0.7, 0, 0.5, 0.5, 0.5, 0.5);
  return s;
}

function shieldShape() {
  const s = new THREE.Shape();
  s.moveTo(0, 1);
  s.lineTo(0.9, 0.8);
  s.lineTo(0.9, 0);
  s.bezierCurveTo(0.9, -0.7, 0.4, -1.1, 0, -1.4);
  s.bezierCurveTo(-0.4, -1.1, -0.9, -0.7, -0.9, 0);
  s.lineTo(-0.9, 0.8);
  s.lineTo(0, 1);
  return s;
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

// Mouse position in -1..1, tracked on window so the canvas can stay
// pointer-events: none (it never blocks text or buttons).
function usePointer() {
  const pointer = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const onMove = (e) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);
  return pointer;
}

function Heart({ reduced }) {
  const ref = useRef();
  const geometry = useMemo(() => {
    const geo = new THREE.ExtrudeGeometry(heartShape(), {
      depth: 0.45,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 2,
      curveSegments: 24,
    });
    geo.center();
    return geo;
  }, []);

  useFrame((state) => {
    if (reduced || !ref.current) return;
    const t = state.clock.elapsedTime;
    // Gentle heartbeat pulse.
    ref.current.scale.setScalar(1 + Math.sin(t * 2.2) * 0.045);
    ref.current.rotation.y = Math.sin(t * 0.5) * 0.25;
    ref.current.position.y = 0.1 + Math.sin(t * 0.9) * 0.08;
  });

  return (
    <mesh ref={ref} geometry={geometry} position={[0, 0.1, 0]}>
      <meshStandardMaterial color="#e11d48" roughness={0.35} metalness={0.05} />
    </mesh>
  );
}

function MedicalCross({ position, reduced, phase = 0 }) {
  const ref = useRef();
  useFrame((state) => {
    if (reduced || !ref.current) return;
    const t = state.clock.elapsedTime + phase;
    ref.current.position.y = position[1] + Math.sin(t) * 0.12;
    ref.current.rotation.z = Math.sin(t * 0.6) * 0.12;
  });
  return (
    <group ref={ref} position={position}>
      <mesh>
        <boxGeometry args={[0.9, 0.32, 0.32]} />
        <meshStandardMaterial color="#16a34a" roughness={0.4} />
      </mesh>
      <mesh>
        <boxGeometry args={[0.32, 0.9, 0.32]} />
        <meshStandardMaterial color="#16a34a" roughness={0.4} />
      </mesh>
    </group>
  );
}

function Shield({ position, reduced, phase = 0 }) {
  const ref = useRef();
  const geometry = useMemo(() => {
    const geo = new THREE.ExtrudeGeometry(shieldShape(), {
      depth: 0.3,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 2,
      curveSegments: 12,
    });
    geo.center();
    return geo;
  }, []);

  useFrame((state) => {
    if (reduced || !ref.current) return;
    const t = state.clock.elapsedTime + phase;
    ref.current.position.y = position[1] + Math.sin(t * 0.8) * 0.1;
    ref.current.rotation.y = Math.sin(t * 0.4) * 0.2;
  });

  return (
    <group ref={ref} position={position}>
      <mesh geometry={geometry} scale={0.85}>
        <meshStandardMaterial color="#0d9488" roughness={0.35} metalness={0.1} />
      </mesh>
      {/* White plus on the shield face. */}
      <mesh position={[0, 0.1, 0.22]}>
        <boxGeometry args={[0.55, 0.18, 0.1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.1, 0.22]}>
        <boxGeometry args={[0.18, 0.55, 0.1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.4} />
      </mesh>
    </group>
  );
}

function Pill({ position, color, rotation, reduced, phase = 0 }) {
  const ref = useRef();
  useFrame((state) => {
    if (reduced || !ref.current) return;
    const t = state.clock.elapsedTime + phase;
    ref.current.position.y = position[1] + Math.sin(t * 0.9) * 0.1;
    ref.current.rotation.z = rotation[2] + Math.sin(t * 0.5) * 0.1;
  });
  return (
    <mesh ref={ref} position={position} rotation={rotation}>
      <capsuleGeometry args={[0.18, 0.5, 6, 12]} />
      <meshStandardMaterial color={color} roughness={0.3} />
    </mesh>
  );
}

// Fixed dot positions (deterministic — no random layout shift).
const DOTS = [
  [-2.9, 2.2, -1, 0.09],
  [2.9, 2.4, -1, 0.11],
  [-3.1, -0.6, -1.2, 0.08],
  [3.1, -0.4, -1.2, 0.09],
  [-1.4, 2.6, -1.4, 0.07],
  [1.2, 2.7, -1.4, 0.08],
  [-2.6, -2.4, -1, 0.1],
  [2.7, -2.3, -1, 0.08],
  [0, 2.9, -1.6, 0.07],
  [0.4, -2.8, -1.4, 0.09],
];

function Dots({ reduced }) {
  const ref = useRef();
  useFrame((state) => {
    if (reduced || !ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.children.forEach((child, i) => {
      child.position.y = DOTS[i][1] + Math.sin(t * 0.7 + i * 1.3) * 0.15;
    });
  });
  return (
    <group ref={ref}>
      {DOTS.map((d, i) => (
        <mesh key={i} position={[d[0], d[1], d[2]]}>
          <sphereGeometry args={[d[3], 12, 12]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? "#86efac" : "#fda4af"}
            roughness={0.5}
          />
        </mesh>
      ))}
    </group>
  );
}

function Ring({ reduced }) {
  const ref = useRef();
  useFrame((state) => {
    if (reduced || !ref.current) return;
    ref.current.rotation.z = state.clock.elapsedTime * 0.12;
  });
  return (
    <mesh ref={ref} rotation={[Math.PI / 2.6, 0.15, 0]}>
      <torusGeometry args={[2.45, 0.045, 12, 72]} />
      <meshStandardMaterial color="#22c55e" roughness={0.4} />
    </mesh>
  );
}

function Scene({ reduced }) {
  const group = useRef();
  const pointer = usePointer();

  useFrame((state, delta) => {
    if (reduced || !group.current) return;
    // Gentle mouse parallax, eased toward the pointer.
    group.current.rotation.y = THREE.MathUtils.damp(
      group.current.rotation.y,
      pointer.current.x * 0.35,
      4,
      delta,
    );
    group.current.rotation.x = THREE.MathUtils.damp(
      group.current.rotation.x,
      -pointer.current.y * 0.2,
      4,
      delta,
    );
  });

  return (
    <group ref={group}>
      <Ring reduced={reduced} />
      <Heart reduced={reduced} />
      <MedicalCross position={[2.1, 1.5, -0.5]} reduced={reduced} phase={1.2} />
      <Shield position={[-2.2, 1.1, -0.8]} reduced={reduced} phase={2.1} />
      <Pill
        position={[1.9, -1.6, 0.2]}
        color="#f59e0b"
        rotation={[0.4, 0.3, 0.9]}
        reduced={reduced}
        phase={0.6}
      />
      <Pill
        position={[-1.9, -1.7, 0.1]}
        color="#ffffff"
        rotation={[0.3, -0.2, -0.7]}
        reduced={reduced}
        phase={1.7}
      />
      <Dots reduced={reduced} />
    </group>
  );
}

export default function Hero3D() {
  const reduced = usePrefersReducedMotion();
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 8], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      frameloop={reduced ? "demand" : "always"}
      aria-hidden="true"
      style={{ pointerEvents: "none" }}
    >
      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 6, 6]} intensity={1.4} />
      <directionalLight position={[-5, -2, 3]} intensity={0.4} color="#bbf7d0" />
      <Scene reduced={reduced} />
    </Canvas>
  );
}
