"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

function TopographicHorizon({
  mouseRef
}: {
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const starsRef = useRef<THREE.Points>(null);

  const starPositions = useMemo(() => {
    const count = 420;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 19.19) * 43758.5453;
      const s2 = Math.sin(i * 47.73) * 19283.2341;
      const s3 = Math.sin(i * 91.37) * 31827.9912;
      const u = s1 - Math.floor(s1);
      const v = s2 - Math.floor(s2);
      const w = s3 - Math.floor(s3);
      arr[i * 3] = (u - 0.5) * 28;
      arr[i * 3 + 1] = (v - 0.3) * 16;
      arr[i * 3 + 2] = -2 - w * 16;
    }
    return arr;
  }, []);

  const geometry = useMemo(() => {
    return new THREE.PlaneGeometry(34, 22, 44, 30);
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const posAttr = geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const wave =
        Math.sin(x * 0.35 + t * 0.55) * 0.28 +
        Math.cos(y * 0.42 + t * 0.45) * 0.24;
      posAttr.setZ(i, wave);
    }
    posAttr.needsUpdate = true;

    if (meshRef.current) {
      meshRef.current.rotation.z = THREE.MathUtils.lerp(
        meshRef.current.rotation.z,
        mouseRef.current.x * 0.06,
        0.04
      );
    }

    if (starsRef.current) {
      starsRef.current.rotation.y += delta * 0.015;
      starsRef.current.rotation.x = THREE.MathUtils.lerp(
        starsRef.current.rotation.x,
        mouseRef.current.y * 0.05,
        0.03
      );
    }
  });

  return (
    <group>
      <fog attach="fog" args={["#04070d", 4, 20]} />

      {/* Undulating 3D Wireframe Topographic Horizon */}
      <mesh
        ref={meshRef}
        geometry={geometry}
        position={[0, -3.6, -6]}
        rotation={[-Math.PI / 2.35, 0, 0]}
      >
        <meshBasicMaterial
          color="#0ea5e9"
          wireframe
          transparent
          opacity={0.11}
        />
      </mesh>

      {/* Deep-Space Volumetric Dust */}
      <points ref={starsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={starPositions.length / 3}
            array={starPositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.045}
          color="#38bdf8"
          transparent
          opacity={0.32}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

export default function AmbientBackdrop3D() {
  const [supported, setSupported] = useState(false);
  const mouseRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl") || c.getContext("experimental-webgl");
      if (gl) setSupported(true);
    } catch {
      setSupported(false);
    }

    const handleMove = (e: MouseEvent) => {
      mouseRef.current = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: -(e.clientY / window.innerHeight) * 2 + 1
      };
    };
    window.addEventListener("mousemove", handleMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMove);
  }, []);

  if (!supported) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-0 opacity-85">
      <Canvas
        camera={{ position: [0, 0.5, 5.5], fov: 55 }}
        dpr={[1, 1.4]}
        gl={{ antialias: false, alpha: true, powerPreference: "low-power" }}
      >
        <TopographicHorizon mouseRef={mouseRef} />
      </Canvas>
    </div>
  );
}
