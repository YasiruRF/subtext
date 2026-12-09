"use client";

import { useEffect, type ButtonHTMLAttributes } from "react";
import {
  motion,
  useReducedMotion,
  useSpring,
  useTransform
} from "framer-motion";

/** Spring-driven number that counts toward its value. */
export function Counter({
  value,
  decimals = 0,
  suffix = "",
  className = ""
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const spring = useSpring(0, { stiffness: 70, damping: 20 });
  const text = useTransform(spring, (v) => `${v.toFixed(decimals)}${suffix}`);

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  if (reduce) {
    return (
      <span className={`tabular-nums ${className}`}>
        {value.toFixed(decimals)}
        {suffix}
      </span>
    );
  }
  return <motion.span className={`tabular-nums ${className}`}>{text}</motion.span>;
}

type Variant = "primary" | "ghost" | "quiet";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-signal text-lab hover:bg-signal-hover",
  ghost:
    "border border-line-strong text-fg hover:border-fg/40 hover:bg-fg/[0.04]",
  quiet: "text-fg-muted hover:text-fg"
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-sm font-medium transition-[transform,background-color,border-color,color] duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
    />
  );
}
