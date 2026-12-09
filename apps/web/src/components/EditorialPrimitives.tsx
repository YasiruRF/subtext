"use client";

import React, { useEffect, useRef } from "react";
import {
  AnimatePresence,
  motion,
  useSpring,
  useTransform
} from "framer-motion";

/**
 * Cursor-magnetic sculptural action trigger inspired by Lusion / Obys CTAs.
 */
export function MagneticAction({
  children,
  onClick,
  disabled = false,
  variant = "ink",
  className = ""
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "ink" | "vermilion" | "paper";
  className?: string;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const x = useSpring(0, { stiffness: 240, damping: 18, mass: 0.4 });
  const y = useSpring(0, { stiffness: 240, damping: 18, mass: 0.4 });

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    x.set((e.clientX - cx) * 0.28);
    y.set((e.clientY - cy) * 0.28);
  };

  const handleLeave = () => {
    x.set(0);
    y.set(0);
  };

  const palette =
    variant === "vermilion"
      ? "bg-vermilion text-paper hover:bg-ink"
      : variant === "paper"
        ? "bg-paper text-ink hover:bg-vermilion hover:text-paper"
        : "bg-ink text-paper hover:bg-vermilion";

  return (
    <motion.button
      ref={ref}
      type="button"
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{ x, y }}
      whileTap={{ scale: 0.96 }}
      className={`group relative inline-flex items-center justify-center gap-3 px-7 py-4 rounded-full font-mono text-xs uppercase tracking-[0.18em] transition-colors duration-300 disabled:opacity-35 disabled:pointer-events-none select-none ${palette} ${className}`}
    >
      {children}
    </motion.button>
  );
}

/**
 * Mechanical split-flap inline rotary stamp (replaces conventional <select> dropdowns).
 */
export function RotaryStamp<T extends string>({
  prefix,
  value,
  options,
  onChange,
  dark = false
}: {
  prefix: string;
  value: T;
  options: ReadonlyArray<{ id: T; label: string }>;
  onChange: (next: T) => void;
  dark?: boolean;
}) {
  const currentIdx = Math.max(
    0,
    options.findIndex((o) => o.id === value)
  );
  const current = options[currentIdx] ?? options[0]!;

  const cycleNext = () => {
    const next = options[(currentIdx + 1) % options.length]!;
    onChange(next.id);
  };

  return (
    <button
      type="button"
      onClick={cycleNext}
      className={`group inline-flex items-center gap-2.5 py-2 px-3 transition-colors font-mono text-[11px] uppercase tracking-[0.14em] select-none ${
        dark
          ? "text-paper/70 hover:text-paper"
          : "text-ink-muted hover:text-ink"
      }`}
    >
      <span className="opacity-60">{prefix}</span>
      <span className="relative inline-flex items-center gap-2 overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={current.id}
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -14, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className={`font-medium border-b pb-0.5 ${
              dark
                ? "text-paper border-paper/40 group-hover:border-vermilion"
                : "text-ink border-ink/40 group-hover:border-vermilion"
            }`}
          >
            {current.label}
          </motion.span>
        </AnimatePresence>
        <span className="text-vermilion text-xs transition-transform duration-300 group-hover:rotate-180">
          ↻
        </span>
      </span>
    </button>
  );
}

/**
 * Spring-interpolated editorial numeric counter.
 */
export function RollingDigits({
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
    stiffness: 85,
    damping: 20,
    mass: 0.9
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
 * Swiss architectural corner registration crosshair (+).
 */
export function RegistrationMark({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`font-mono text-[11px] leading-none select-none opacity-35 ${className}`}
    >
      +
    </span>
  );
}
