"use client";

import { useEffect, useRef, type ButtonHTMLAttributes } from "react";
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
  const spring = useSpring(0, { stiffness: 60, damping: 20 });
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
  ghost: "border border-line-strong text-fg hover:border-fg/40 hover:bg-fg/[0.05]",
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
      className={`inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-sm font-medium transition-[transform,background-color,border-color,color] duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
    />
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-grid min-w-[1.6rem] place-items-center rounded-full border border-line-strong px-1.5 py-0.5 font-mono text-[11px] text-fg-muted">
      {children}
    </kbd>
  );
}

const LETTERS = "ABCDEFGH";

export interface OptionRow {
  id: string;
  label: string;
  note?: string;
}

/**
 * Giant lettered answer rows. Selecting sweeps the storm colour across the row.
 * Keys A-H / 1-8 are wired by the parent so every screen shares one handler.
 */
export function OptionRows({
  options,
  selectedId,
  onPick,
  onHover,
  compact = false
}: {
  options: ReadonlyArray<OptionRow>;
  selectedId?: string;
  onPick: (id: string) => void;
  onHover?: () => void;
  compact?: boolean;
}) {
  const reduce = useReducedMotion();
  return (
    <div role="radiogroup" className="border-b border-line">
      {options.map((opt, i) => {
        const selected = opt.id === selectedId;
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onPick(opt.id)}
            onMouseEnter={onHover}
            className="group relative flex w-full items-center gap-4 overflow-hidden border-t border-line py-4 text-left md:gap-6 md:py-5"
          >
            <motion.span
              aria-hidden="true"
              className="absolute inset-0 origin-left bg-signal"
              initial={false}
              animate={{ scaleX: selected ? 1 : 0 }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 180, damping: 26 }}
            />
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-fg/[0.04] opacity-0 transition-opacity group-hover:opacity-100"
            />
            <span
              className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-full border font-mono text-sm transition-colors ${
                selected ? "border-lab/40 text-lab" : "border-line-strong text-fg-muted group-hover:border-signal group-hover:text-signal"
              }`}
            >
              {LETTERS[i]}
            </span>
            <span
              className={`relative font-display leading-tight tracking-[-0.02em] transition-[color,transform] duration-300 ${compact ? "text-lg md:text-2xl" : "text-2xl md:text-4xl"} ${
                selected ? "text-lab" : "text-fg group-hover:translate-x-2"
              }`}
            >
              {opt.label}
            </span>
            {opt.note && (
              <span
                className={`relative ml-auto hidden shrink-0 text-sm sm:block ${
                  selected ? "text-lab/80" : "text-fg-muted"
                }`}
              >
                {opt.note}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Index of a pressed A-H or 1-8 key, or -1. */
export function optionKeyIndex(e: KeyboardEvent): number {
  if (e.metaKey || e.ctrlKey || e.altKey) return -1;
  const k = e.key.toUpperCase();
  const letter = LETTERS.indexOf(k);
  if (k.length === 1 && letter >= 0) return letter;
  const n = Number(e.key);
  return Number.isInteger(n) && n >= 1 && n <= 8 ? n - 1 : -1;
}

/** Decoding text effect used as the loading state. Writes to the DOM, never to React state. */
export function ScrambleText({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.textContent = text;
      return;
    }
    const glyphs = "#%&*+=<>/\\|01~^";
    const cycle = text.length * 2 + 80;
    let frame = 0;
    let raf = 0;
    const tick = () => {
      frame++;
      const revealed = Math.floor((frame % cycle) / 2);
      let out = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i]!;
        out += i < revealed || ch === " " ? ch : glyphs[Math.floor(Math.random() * glyphs.length)];
      }
      el.textContent = out;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text]);

  return (
    <>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden="true" className={className}>
        {text}
      </span>
    </>
  );
}
