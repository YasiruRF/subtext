"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useSpring, useTransform } from "framer-motion";
import type { ThreatLevel } from "@subtext/engine";

const CIPHER_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ΔΣΨΩΞΦ#/%";

/**
 * Cryptographic scramble-to-plaintext reveal animation.
 */
export function DecryptedText({
  text,
  className = "",
  speedMs = 22
}: {
  text: string;
  className?: string;
  speedMs?: number;
}) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    let iteration = 0;
    const totalLength = text.length;
    const step = Math.max(1, Math.ceil(totalLength / 22));

    const interval = window.setInterval(() => {
      setDisplay(
        text
          .split("")
          .map((char, idx) => {
            if (char === " " || char === '"' || char === "“" || char === "”") {
              return char;
            }
            if (idx < iteration) {
              return text[idx];
            }
            return CIPHER_GLYPHS[
              Math.floor(Math.random() * CIPHER_GLYPHS.length)
            ];
          })
          .join("")
      );

      iteration += step;
      if (iteration >= totalLength) {
        setDisplay(text);
        window.clearInterval(interval);
      }
    }, speedMs);

    return () => window.clearInterval(interval);
  }, [text, speedMs]);

  return <span className={className}>{display}</span>;
}

/**
 * Spring-interpolated rolling number counter.
 */
export function AnimatedNumber({
  value,
  decimals = 0,
  suffix = "",
  prefix = "",
  className = ""
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  className?: string;
}) {
  const spring = useSpring(value, {
    stiffness: 95,
    damping: 20,
    mass: 0.8
  });

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  const formatted = useTransform(
    spring,
    (latest) => `${prefix}${latest.toFixed(decimals)}${suffix}`
  );

  return <motion.span className={className}>{formatted}</motion.span>;
}

/**
 * Multi-ring animated SVG radial reactor gauge for Confidence & Threat telemetry.
 */
export function ConfidenceReactorRing({
  score,
  threatLevel,
  size = 116
}: {
  score: number;
  threatLevel: ThreatLevel;
  size?: number;
}) {
  const strokeWidth = 7;
  const radius = (size - strokeWidth * 3) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, score));
  const dashOffset = circumference - (clamped / 100) * circumference;

  const colorHex =
    threatLevel === "BENIGN_LITERAL"
      ? "#10b981"
      : threatLevel === "LOW_AMBIGUITY"
        ? "#38bdf8"
        : threatLevel === "ELEVATED_IMPLICATURE"
          ? "#f59e0b"
          : "#f43f5e";

  return (
    <div
      className="relative inline-flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      {/* Outer Slowly Rotating Calibrated Bezel */}
      <motion.svg
        width={size}
        height={size}
        className="absolute inset-0"
        animate={{ rotate: 360 }}
        transition={{ duration: 26, repeat: Infinity, ease: "linear" }}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={size / 2 - 3}
          fill="none"
          stroke={colorHex}
          strokeOpacity={0.28}
          strokeWidth={1.2}
          strokeDasharray="3 6"
        />
      </motion.svg>

      {/* Main Spring Arc */}
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(30, 41, 59, 0.75)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={colorHex}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
          style={{
            filter: `drop-shadow(0 0 8px ${colorHex}80)`
          }}
        />
      </svg>

      {/* Center Readout */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <AnimatedNumber
          value={clamped}
          suffix="%"
          className="text-2xl font-bold font-mono text-white tracking-tight"
        />
        <span className="text-[9px] font-mono uppercase tracking-widest text-slate-400">
          CONFIDENCE
        </span>
      </div>
    </div>
  );
}

/**
 * Interactive cursor-spotlight & optional 3D perspective card with glassmorphic border glow.
 */
export function SpotlightCard({
  children,
  className = "",
  enableTilt = false,
  accentColor = "rgba(56, 189, 248, 0.22)"
}: {
  children: React.ReactNode;
  className?: string;
  enableTilt?: boolean;
  accentColor?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ x: 0, y: 0, active: false });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setCoords({ x, y, active: true });

    if (enableTilt) {
      const relX = x / rect.width;
      const relY = y / rect.height;
      setTilt({
        rx: (0.5 - relY) * 6.5,
        ry: (relX - 0.5) * 6.5
      });
    }
  };

  const onMouseLeave = () => {
    setCoords((prev) => ({ ...prev, active: false }));
    if (enableTilt) {
      setTilt({ rx: 0, ry: 0 });
    }
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      style={{
        transform: enableTilt
          ? `perspective(1200px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`
          : undefined,
        transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)"
      }}
      className={`relative rounded-2xl forensic-panel overflow-hidden group ${className}`}
    >
      {/* Top Precision Laser Highlight */}
      <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-sky-400/50 to-transparent opacity-70" />

      {/* Cursor-Tracking Volumetric Spotlight */}
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity: coords.active ? 1 : 0,
          background: `radial-gradient(460px circle at ${coords.x}px ${coords.y}px, ${accentColor}, transparent 45%)`
        }}
      />

      <div className="relative z-10">{children}</div>
    </div>
  );
}

/**
 * Animated 3-Stage Forensic Pipeline Stepper with sliding layoutId neon indicator.
 */
export function StagePipelineStepper({
  currentStep
}: {
  currentStep: "INTAKE" | "INTERROGATION" | "VERDICT";
}) {
  const steps = [
    { id: "INTAKE", code: "01", label: "INCIDENT INTERCEPT" },
    { id: "INTERROGATION", code: "02", label: "BAYESIAN INTERROGATION" },
    { id: "VERDICT", code: "03", label: "CLASSIFIED DOSSIER" }
  ] as const;

  const activeIdx = steps.findIndex((s) => s.id === currentStep);

  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3 p-1.5 rounded-2xl bg-slate-950/80 border border-slate-800/90 backdrop-blur-xl">
      {steps.map((st, idx) => {
        const isCurrent = st.id === currentStep;
        const isCompleted = idx < activeIdx;
        return (
          <div
            key={st.id}
            className="relative px-3 py-2.5 rounded-xl flex items-center gap-2.5 overflow-hidden"
          >
            {isCurrent && (
              <motion.div
                layoutId="active-pipeline-stage"
                transition={{ type: "spring", stiffness: 360, damping: 32 }}
                className="absolute inset-0 rounded-xl bg-gradient-to-r from-sky-500/20 via-sky-400/10 to-amber-500/15 border border-sky-400/40 shadow-[0_0_24px_rgba(56,189,248,0.18)]"
              />
            )}

            <span
              className={`relative z-10 w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-mono font-bold transition-colors ${
                isCurrent
                  ? "bg-sky-400 text-slate-950"
                  : isCompleted
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    : "bg-slate-900 text-slate-500 border border-slate-800"
              }`}
            >
              {isCompleted ? "✓" : st.code}
            </span>

            <div className="relative z-10 min-w-0">
              <div
                className={`text-[10px] sm:text-xs font-mono font-semibold truncate ${
                  isCurrent
                    ? "text-white"
                    : isCompleted
                      ? "text-slate-300"
                      : "text-slate-500"
                }`}
              >
                {st.label}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
