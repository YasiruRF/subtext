"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ThreatLevel } from "@subtext/engine";

export type EditorialAct = "INTAKE" | "SCANNING" | "INTERROGATION" | "VERDICT";

export interface PolygraphSculptureProps {
  act: EditorialAct;
  /** Increments on every keystroke or answer click to fire physical harmonic ripples */
  impulseNonce: number;
  /** Spatial pull direction [-1..1, -1..1] when hovering over quadrant answers */
  pullVector?: { x: number; y: number };
  /** 0..1 calculated pragmatic tension / entropy */
  tension?: number;
  threatLevel?: ThreatLevel;
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uImpulse;
  uniform float uTension;
  uniform vec2 uPull;

  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vDisplacement;

  // Ashima 3D Simplex Noise
  vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
  vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}

  float snoise(vec3 v){
    const vec2  C = vec2(1.0/6.0, 1.0/3.0);
    const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);

    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);

    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);

    vec3 x1 = x0 - i1 + 1.0 * C.xxx;
    vec3 x2 = x0 - i2 + 2.0 * C.xxx;
    vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;

    i = mod(i, 289.0);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));

    float n_ = 1.0/7.0;
    vec3  ns = n_ * D.wyz - D.xzx;

    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);

    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);

    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);

    vec4 s0 = floor(b0)*2.0 + 1.0;
    vec4 s1 = floor(b1)*2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));

    vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;

    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);

    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;

    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }

  float computeField(vec3 p) {
    float slowFold = snoise(p * 1.12 + vec3(uTime * 0.22, -uTime * 0.17, uTime * 0.14)) * 0.24;
    float harmonic = snoise(p * 2.55 - vec3(uTime * 0.55)) * (0.06 + uTension * 0.16 + uImpulse * 0.24);
    vec3 pullVec = vec3(uPull.x, uPull.y, 0.25);
    float pullBias = max(0.0, dot(normalize(p), pullVec)) * length(uPull) * 0.36;
    return slowFold + harmonic + pullBias;
  }

  void main() {
    float disp = computeField(position);
    vDisplacement = disp;

    // Finite-difference perturbed normal for liquid specular shading
    float eps = 0.015;
    vec3 tangent1 = normalize(cross(normal, vec3(0.0, 1.0, 0.001)));
    vec3 tangent2 = normalize(cross(normal, tangent1));

    vec3 p0 = position + normal * disp;
    vec3 p1 = (position + tangent1 * eps) + normal * computeField(position + tangent1 * eps);
    vec3 p2 = (position + tangent2 * eps) + normal * computeField(position + tangent2 * eps);

    vec3 perturbedNormal = normalize(cross(p1 - p0, p2 - p0));
    vNormal = normalize(normalMatrix * perturbedNormal);

    vec4 mvPosition = modelViewMatrix * vec4(p0, 1.0);
    vViewPos = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uDarkroom;
  uniform float uVermilionHeat;
  uniform float uImpulse;

  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vDisplacement;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);

    vec3 keyLight = normalize(vec3(2.4, 3.2, 2.8));
    vec3 fillLight = normalize(vec3(-2.6, -1.8, 1.5));

    float diffKey = max(dot(N, keyLight), 0.0);
    float diffFill = max(dot(N, fillLight), 0.0);

    vec3 H = normalize(keyLight + V);
    float spec = pow(max(dot(N, H), 0.0), 46.0);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.1);

    // Paper Studio Polarity: Sculpted Matte Ceramic-Graphite + Limestone sheen
    vec3 paperShadow = vec3(0.11, 0.105, 0.098);
    vec3 paperMid = vec3(0.32, 0.305, 0.285);
    vec3 paperHighlight = vec3(0.95, 0.935, 0.91);

    vec3 paperSurface = mix(paperShadow, paperMid, diffKey * 0.85 + diffFill * 0.25);
    paperSurface = mix(paperSurface, paperHighlight, spec * 0.72 + fresnel * 0.32);

    // Darkroom Polarity: Molten Obsidian + Alabaster Rim + Vermilion Subsurface
    vec3 darkBase = vec3(0.045, 0.042, 0.039);
    vec3 darkMid = vec3(0.17, 0.16, 0.15);
    vec3 darkHighlight = vec3(0.96, 0.94, 0.90);

    vec3 darkSurface = mix(darkBase, darkMid, diffKey * 0.75);
    darkSurface = mix(darkSurface, darkHighlight, spec * 0.85);

    vec3 baseColor = mix(paperSurface, darkSurface, uDarkroom);

    // Surgical International Signal Vermilion (#FF3B1D) on Fresnel & Displacement Crests
    vec3 vermilion = vec3(1.0, 0.231, 0.114);
    float crest = smoothstep(0.08, 0.34, vDisplacement);
    float rimMask = fresnel * (0.28 + uVermilionHeat * 0.55 + uImpulse * 0.55 + crest * 0.45);
    baseColor = mix(baseColor, vermilion, clamp(rimMask, 0.0, 0.86));

    // Micro-dither to prevent 8-bit gradient banding
    float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.015;
    baseColor += grain;

    float alpha = mix(0.86, 0.96, uDarkroom);
    gl_FragColor = vec4(baseColor, alpha);
  }
`;

function FerrofluidArtifact({
  act,
  impulseNonce,
  pullVector = { x: 0, y: 0 },
  tension = 0.25,
  threatLevel
}: PolygraphSculptureProps) {
  const groupRef = useRef<THREE.Group>(null);
  const ringARef = useRef<THREE.Mesh>(null);
  const ringBRef = useRef<THREE.Mesh>(null);
  const impulseValueRef = useRef(0);
  const lastNonceRef = useRef(impulseNonce);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uImpulse: { value: 0 },
      uTension: { value: 0.25 },
      uPull: { value: new THREE.Vector2(0, 0) },
      uDarkroom: { value: 0 },
      uVermilionHeat: { value: 0.25 }
    }),
    []
  );

  useFrame((state, delta) => {
    if (impulseNonce !== lastNonceRef.current) {
      lastNonceRef.current = impulseNonce;
      impulseValueRef.current = Math.min(1.3, impulseValueRef.current + 0.72);
    }
    impulseValueRef.current = THREE.MathUtils.lerp(
      impulseValueRef.current,
      0,
      Math.min(1, delta * 3.4)
    );

    const isDarkroom = act === "INTERROGATION" || act === "SCANNING" ? 1.0 : 0.0;
    const targetTension =
      act === "SCANNING"
        ? 0.92
        : act === "INTERROGATION"
          ? 0.52
          : threatLevel === "CRITICAL_DIVERGENCE"
            ? 0.68
            : threatLevel === "BENIGN_LITERAL"
              ? 0.12
              : tension;

    const targetHeat =
      threatLevel === "CRITICAL_DIVERGENCE"
        ? 0.95
        : threatLevel === "ELEVATED_IMPLICATURE"
          ? 0.65
          : act === "INTERROGATION" || act === "SCANNING"
            ? 0.58
            : 0.24;

    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uImpulse.value = impulseValueRef.current;
    uniforms.uTension.value = THREE.MathUtils.lerp(
      uniforms.uTension.value,
      targetTension,
      0.06
    );
    uniforms.uDarkroom.value = THREE.MathUtils.lerp(
      uniforms.uDarkroom.value,
      isDarkroom,
      0.07
    );
    uniforms.uVermilionHeat.value = THREE.MathUtils.lerp(
      uniforms.uVermilionHeat.value,
      targetHeat,
      0.06
    );

    const desiredPullX = pullVector.x || state.pointer.x * 0.25;
    const desiredPullY = pullVector.y || state.pointer.y * 0.25;
    uniforms.uPull.value.x = THREE.MathUtils.lerp(
      uniforms.uPull.value.x,
      desiredPullX,
      0.08
    );
    uniforms.uPull.value.y = THREE.MathUtils.lerp(
      uniforms.uPull.value.y,
      desiredPullY,
      0.08
    );

    // Spatial Camera / Sculpture Choreography across the 3 Editorial Acts
    if (groupRef.current) {
      const targetX =
        act === "INTAKE" ? 1.35 : act === "VERDICT" ? 1.65 : 0.0;
      const targetY =
        act === "INTAKE" ? 0.05 : act === "VERDICT" ? 0.35 : 0.0;
      const targetScale =
        act === "INTAKE"
          ? 1.05
          : act === "INTERROGATION" || act === "SCANNING"
            ? 1.18
            : 0.88;

      groupRef.current.position.x = THREE.MathUtils.lerp(
        groupRef.current.position.x,
        targetX,
        0.05
      );
      groupRef.current.position.y = THREE.MathUtils.lerp(
        groupRef.current.position.y,
        targetY,
        0.05
      );
      const nextScale = THREE.MathUtils.lerp(
        groupRef.current.scale.x,
        targetScale,
        0.05
      );
      groupRef.current.scale.setScalar(nextScale);

      groupRef.current.rotation.y += delta * 0.14;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        -state.pointer.y * 0.18,
        0.05
      );
    }

    if (ringARef.current) {
      ringARef.current.rotation.z += delta * 0.16;
    }
    if (ringBRef.current) {
      ringBRef.current.rotation.y -= delta * 0.12;
    }
  });

  const ringColor =
    act === "INTERROGATION" || act === "SCANNING" ? "#F2EFE9" : "#121211";

  return (
    <group ref={groupRef} position={[1.35, 0.05, 0]}>
      {/* Bespoke GLSL Simplex-Noise Ferrofluid Sculpture */}
      <mesh>
        <icosahedronGeometry args={[1.32, 64]} />
        <shaderMaterial
          vertexShader={VERTEX_SHADER}
          fragmentShader={FRAGMENT_SHADER}
          uniforms={uniforms}
          transparent
        />
      </mesh>

      {/* Architectural 1px Drafting Calibration Meridians */}
      <mesh ref={ringARef} rotation={[Math.PI / 3.1, 0.35, 0]}>
        <torusGeometry args={[1.95, 0.004, 12, 180]} />
        <meshBasicMaterial color={ringColor} transparent opacity={0.18} />
      </mesh>

      <mesh ref={ringBRef} rotation={[-Math.PI / 4, -0.45, 0.2]}>
        <torusGeometry args={[2.28, 0.003, 12, 180]} />
        <meshBasicMaterial color="#FF3B1D" transparent opacity={0.32} />
      </mesh>
    </group>
  );
}

export default function PolygraphSculpture3D(props: PolygraphSculptureProps) {
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl") || c.getContext("experimental-webgl");
      if (!gl) setSupported(false);
    } catch {
      setSupported(false);
    }
  }, []);

  if (!supported) {
    return (
      <div className="fixed inset-0 pointer-events-none z-0 flex items-center justify-end pr-20 opacity-30">
        <div className="w-[420px] h-[420px] rounded-full border border-current" />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 pointer-events-none z-0">
      <Canvas
        camera={{ position: [0, 0, 5.2], fov: 42 }}
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true }}
      >
        <FerrofluidArtifact {...props} />
      </Canvas>
    </div>
  );
}
