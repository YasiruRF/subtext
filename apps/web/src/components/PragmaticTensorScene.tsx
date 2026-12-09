"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Float,
  Html,
  MeshDistortMaterial,
  OrbitControls,
  Sparkles
} from "@react-three/drei";
import { motion } from "framer-motion";
import * as THREE from "three";
import type { ThreatLevel } from "@subtext/engine";

export type TensorMode = "STANDBY" | "SCANNING" | "INTERROGATION" | "VERDICT";

export interface HypothesisNodeTelemetry {
  id: string;
  code: string;
  label: string;
  probability: number; // 0..1
  threatLevel: ThreatLevel;
  isWinner?: boolean;
}

interface PragmaticTensorSceneProps {
  mode: TensorMode;
  threatLevel?: ThreatLevel;
  confidenceScore?: number;
  hypotheses?: HypothesisNodeTelemetry[];
}

function getTargetHex(mode: TensorMode, threat?: ThreatLevel): string {
  if (mode === "SCANNING" || mode === "INTERROGATION") {
    return "#f59e0b";
  }
  if (mode === "VERDICT") {
    switch (threat) {
      case "BENIGN_LITERAL":
        return "#10b981";
      case "LOW_AMBIGUITY":
        return "#06b6d4";
      case "ELEVATED_IMPLICATURE":
        return "#f59e0b";
      case "CRITICAL_DIVERGENCE":
        return "#f43f5e";
      default:
        return "#38bdf8";
    }
  }
  return "#38bdf8";
}

function getHypothesisHex(threat: ThreatLevel): string {
  switch (threat) {
    case "BENIGN_LITERAL":
      return "#10b981";
    case "LOW_AMBIGUITY":
      return "#38bdf8";
    case "ELEVATED_IMPLICATURE":
      return "#f59e0b";
    case "CRITICAL_DIVERGENCE":
      return "#f43f5e";
  }
}

function CoreAssembly({
  mode,
  threatLevel,
  hypotheses = []
}: PragmaticTensorSceneProps) {
  const outerCageRef = useRef<THREE.Mesh>(null);
  const innerCageRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);
  const radarSweepRef = useRef<THREE.Mesh>(null);

  const activeColorHex = getTargetHex(mode, threatLevel);
  const targetColor = useMemo(
    () => new THREE.Color(activeColorHex),
    [activeColorHex]
  );

  useFrame((state, delta) => {
    const speedMult =
      mode === "SCANNING"
        ? 3.1
        : mode === "INTERROGATION"
          ? 1.65
          : mode === "VERDICT"
            ? 0.9
            : 0.7;

    if (outerCageRef.current) {
      outerCageRef.current.rotation.y += delta * 0.32 * speedMult;
      outerCageRef.current.rotation.x += delta * 0.16 * speedMult;
    }
    if (innerCageRef.current) {
      innerCageRef.current.rotation.y -= delta * 0.48 * speedMult;
      innerCageRef.current.rotation.z += delta * 0.24 * speedMult;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.44 * speedMult;
      ring1Ref.current.rotation.x =
        Math.PI / 2.8 + Math.sin(state.clock.elapsedTime * 0.55) * 0.18;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y -= delta * 0.36 * speedMult;
      ring2Ref.current.rotation.z = Math.PI / 4;
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.x -= delta * 0.28 * speedMult;
    }
    if (radarSweepRef.current) {
      radarSweepRef.current.rotation.z -= delta * 1.9 * speedMult;
    }
  });

  return (
    <group>
      {/* Multi-Point Studio Volumetric Lighting */}
      <ambientLight intensity={0.45} />
      <pointLight position={[4, 4, 4]} intensity={2.8} color={targetColor} />
      <pointLight position={[-4, -3, 3]} intensity={1.5} color="#38bdf8" />
      <pointLight position={[0, -4, -3]} intensity={1.1} color="#818cf8" />

      {/* Central Liquid-Crystal Semantic Nucleus + Counter-Rotating Geodesic Cages */}
      <Float speed={2.4} rotationIntensity={0.35} floatIntensity={0.32}>
        <mesh>
          <icosahedronGeometry args={[0.78, 6]} />
          <MeshDistortMaterial
            color={activeColorHex}
            emissive={activeColorHex}
            emissiveIntensity={0.55}
            roughness={0.12}
            metalness={0.88}
            distort={
              mode === "SCANNING"
                ? 0.48
                : mode === "INTERROGATION"
                  ? 0.34
                  : 0.22
            }
            speed={mode === "SCANNING" ? 5.2 : 2.3}
          />
        </mesh>

        {/* Inner Counter-Rotating Octahedral Lattice */}
        <mesh ref={innerCageRef}>
          <octahedronGeometry args={[1.06, 1]} />
          <meshBasicMaterial
            color="#e2e8f0"
            wireframe
            transparent
            opacity={0.18}
          />
        </mesh>

        {/* Outer Geodesic Icosahedral Shell */}
        <mesh ref={outerCageRef}>
          <icosahedronGeometry args={[1.28, 1]} />
          <meshBasicMaterial
            color={activeColorHex}
            wireframe
            transparent
            opacity={0.34}
          />
        </mesh>
      </Float>

      {/* Equatorial Radar Sweep Cone during Active Analysis */}
      {(mode === "SCANNING" || mode === "INTERROGATION") && (
        <mesh ref={radarSweepRef} rotation={[Math.PI / 2.2, 0, 0]}>
          <circleGeometry args={[2.35, 48, 0, Math.PI * 0.42]} />
          <meshBasicMaterial
            color={activeColorHex}
            transparent
            opacity={0.13}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Precision Gyroscope Gimbal Rings */}
      <mesh ref={ring1Ref}>
        <torusGeometry args={[1.68, 0.014, 16, 120]} />
        <meshBasicMaterial color={activeColorHex} transparent opacity={0.62} />
      </mesh>

      <mesh ref={ring2Ref}>
        <torusGeometry args={[2.04, 0.011, 16, 120]} />
        <meshBasicMaterial color="#94a3b8" transparent opacity={0.34} />
      </mesh>

      <mesh ref={ring3Ref} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.42, 0.009, 16, 140]} />
        <meshBasicMaterial color={activeColorHex} transparent opacity={0.28} />
      </mesh>

      {/* Micro-Quantum Containment Sparkles */}
      <Sparkles
        count={95}
        scale={4.8}
        size={1.7}
        speed={mode === "SCANNING" ? 1.4 : 0.45}
        opacity={0.55}
        color={activeColorHex}
      />

      {/* Orbiting 3D Bayesian Hypothesis Satellites with Tether Filaments & Energy Pulses */}
      {hypotheses.map((hyp, index) => (
        <TetheredHypothesisSatellite
          key={hyp.id}
          hyp={hyp}
          index={index}
          total={hypotheses.length}
          mode={mode}
        />
      ))}
    </group>
  );
}

function TetheredHypothesisSatellite({
  hyp,
  index,
  total,
  mode
}: {
  hyp: HypothesisNodeTelemetry;
  index: number;
  total: number;
  mode: TensorMode;
}) {
  const satGroupRef = useRef<THREE.Group>(null);
  const pulseRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);

  const baseAngle = (index / Math.max(1, total)) * Math.PI * 2;
  const radius = 2.08 + (index % 2) * 0.3;
  const inclination = (index - 1.5) * 0.38;
  const nodeColor = getHypothesisHex(hyp.threatLevel);

  const tetherLine = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array(6); // [0,0,0, x,y,z]
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: nodeColor,
      transparent: true,
      opacity: hyp.isWinner ? 0.65 : 0.28
    });
    return new THREE.Line(geom, mat);
  }, [nodeColor, hyp.isWinner]);

  useFrame((state) => {
    const t =
      state.clock.elapsedTime * (mode === "INTERROGATION" ? 0.36 : 0.22) +
      baseAngle;
    const x = Math.cos(t) * radius;
    const y = Math.sin(t * 1.2) * inclination + Math.sin(t) * 0.32;
    const z = Math.sin(t) * radius;

    if (satGroupRef.current) {
      satGroupRef.current.position.set(x, y, z);
    }

    // Update 3D tether line endpoint from nucleus [0,0,0] -> satellite [x,y,z]
    const posAttr = tetherLine.geometry.attributes
      .position as THREE.BufferAttribute;
    posAttr.setXYZ(0, 0, 0, 0);
    posAttr.setXYZ(1, x, y, z);
    posAttr.needsUpdate = true;

    // Animate energy packet racing outward along the tether filament
    if (pulseRef.current) {
      const speed = 0.7 + hyp.probability * 1.8;
      const prog = (state.clock.elapsedTime * speed + index * 0.25) % 1;
      pulseRef.current.position.set(x * prog, y * prog, z * prog);
    }

    if (haloRef.current) {
      haloRef.current.rotation.z += 0.025;
      haloRef.current.rotation.x += 0.015;
    }
  });

  const sphereScale = 0.09 + hyp.probability * 0.23;

  return (
    <group>
      {/* 3D Tether Beam */}
      <primitive object={tetherLine} />

      {/* Travelling Signal Packet */}
      <mesh ref={pulseRef}>
        <sphereGeometry args={[0.032, 10, 10]} />
        <meshBasicMaterial color={nodeColor} />
      </mesh>

      {/* Satellite Node + Orbital Ring + Floating Telemetry Tag */}
      <group ref={satGroupRef}>
        <mesh>
          <sphereGeometry args={[sphereScale, 24, 24]} />
          <meshStandardMaterial
            color={nodeColor}
            emissive={nodeColor}
            emissiveIntensity={hyp.isWinner ? 1.35 : 0.65}
            roughness={0.15}
            metalness={0.7}
          />
        </mesh>

        {hyp.isWinner && (
          <mesh ref={haloRef}>
            <torusGeometry args={[sphereScale + 0.08, 0.008, 12, 48]} />
            <meshBasicMaterial color={nodeColor} transparent opacity={0.85} />
          </mesh>
        )}

        <Html distanceFactor={7.8} center style={{ pointerEvents: "none" }}>
          <div
            className={`px-2.5 py-1 rounded-lg border text-[10px] font-mono whitespace-nowrap backdrop-blur-md transition-all duration-300 ${
              hyp.isWinner
                ? "bg-slate-950/90 border-sky-400/80 text-white shadow-[0_0_18px_rgba(56,189,248,0.35)] scale-105"
                : "bg-slate-950/75 border-slate-700/70 text-slate-300 opacity-90"
            }`}
          >
            <span className="opacity-75 mr-1.5">{hyp.label.slice(0, 19)}</span>
            <span className="font-bold text-sky-300">
              {Math.round(hyp.probability * 100)}%
            </span>
          </div>
        </Html>
      </group>
    </group>
  );
}

export default function PragmaticTensorScene(props: PragmaticTensorSceneProps) {
  const [webglSupported, setWebglSupported] = useState(true);

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      const gl =
        canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      if (!gl) setWebglSupported(false);
    } catch {
      setWebglSupported(false);
    }
  }, []);

  const accentHex = getTargetHex(props.mode, props.threatLevel);

  return (
    <div className="relative w-full h-[360px] sm:h-[410px] rounded-2xl overflow-hidden forensic-panel group select-none">
      {/* Precision SVG Vector Corner Brackets */}
      <svg
        className="pointer-events-none absolute inset-2.5 w-[calc(100%-20px)] h-[calc(100%-20px)] z-10 opacity-50"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <path
          d="M 0 6 L 0 0 L 6 0 M 94 0 L 100 0 L 100 6 M 100 94 L 100 100 L 94 100 M 6 100 L 0 100 L 0 94"
          fill="none"
          stroke={accentHex}
          strokeWidth="0.45"
        />
      </svg>

      {/* Top HUD Telemetry Bar */}
      <div className="absolute top-4 left-5 right-5 z-10 flex items-center justify-between text-[11px] font-mono text-slate-400 pointer-events-none">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            <span
              className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
              style={{ backgroundColor: accentHex }}
            />
            <span
              className="relative inline-flex rounded-full h-2.5 w-2.5"
              style={{ backgroundColor: accentHex }}
            />
          </span>
          <span className="tracking-widest uppercase text-slate-100 font-semibold">
            QUANTUM TENSOR // {props.mode}
          </span>
        </div>

        {/* Animated Waveform Equalizer Bars */}
        <div className="flex items-center gap-2.5">
          <div className="hidden sm:flex items-end gap-0.5 h-3.5">
            {[0.4, 0.9, 0.6, 1.0, 0.5, 0.8].map((h, i) => (
              <motion.span
                key={i}
                className="w-0.5 rounded-full"
                style={{ backgroundColor: accentHex }}
                animate={{
                  height:
                    props.mode === "SCANNING"
                      ? ["25%", "100%", "35%"]
                      : [`${h * 45}%`, `${h * 95}%`, `${h * 45}%`]
                }}
                transition={{
                  duration: props.mode === "SCANNING" ? 0.55 : 1.4,
                  repeat: Infinity,
                  delay: i * 0.11,
                  ease: "easeInOut"
                }}
              />
            ))}
          </div>

          {typeof props.confidenceScore === "number" && (
            <span className="px-2.5 py-0.5 rounded-md bg-slate-950/90 border border-sky-500/40 text-sky-300 font-semibold shadow">
              {props.confidenceScore}% LOCK
            </span>
          )}
        </div>
      </div>

      {/* 360° Interactive WebGL Stage */}
      {webglSupported ? (
        <div className="w-full h-full cursor-grab active:cursor-grabbing">
          <Canvas
            camera={{ position: [0, 0.15, 5.5], fov: 44 }}
            dpr={[1, 1.8]}
            gl={{ antialias: true, alpha: true }}
          >
            <CoreAssembly {...props} />
            <OrbitControls
              enableZoom={false}
              enablePan={false}
              autoRotate
              autoRotateSpeed={props.mode === "SCANNING" ? 2.4 : 0.55}
              rotateSpeed={0.65}
            />
          </Canvas>
        </div>
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <div
            className="w-44 h-44 rounded-full border-2 border-dashed animate-spin flex items-center justify-center"
            style={{ borderColor: accentHex, animationDuration: "10s" }}
          >
            <div
              className="w-24 h-24 rounded-full opacity-45 blur-md"
              style={{ backgroundColor: accentHex }}
            />
          </div>
        </div>
      )}

      {/* Bottom Corner Reticle Coordinates */}
      <div className="absolute bottom-3.5 left-5 right-5 z-10 flex items-center justify-between text-[10px] font-mono text-slate-400 pointer-events-none">
        <span className="text-slate-500">
          IMPLICATURE_MANIFOLD // {props.hypotheses?.length || 4}D SIMPLEX
        </span>
        <span className="px-2 py-0.5 rounded bg-slate-950/70 border border-slate-800 text-slate-400 group-hover:text-sky-300 group-hover:border-sky-500/40 transition">
          360° DRAG ORBIT ENABLED
        </span>
      </div>
    </div>
  );
}
