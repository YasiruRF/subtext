"use client";

import { useEffect, useRef } from "react";

interface SignalTraceProps {
  /** 0 = calm, 1 = maximum agitation. */
  tension: number;
  /** Increment to inject a spike. */
  pulseKey?: number;
  pulseStrength?: number;
  /** Fast, noisy sweep while the engine is working. */
  scanning?: boolean;
  className?: string;
}

const LANES = ["Breath", "Pulse", "Skin"] as const;
const SAMPLES = 320;
const clamp = (v: number) => Math.max(-1, Math.min(1, v));

/**
 * Three-channel polygraph trace drawn on a 2D canvas.
 * All animation state lives in refs, never in React state.
 */
export default function SignalTrace({
  tension,
  pulseKey = 0,
  pulseStrength = 0.9,
  scanning = false,
  className = ""
}: SignalTraceProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef({ tension, scanning, energy: 0 });

  useEffect(() => {
    live.current.tension = tension;
    live.current.scanning = scanning;
  }, [tension, scanning]);

  useEffect(() => {
    if (pulseKey > 0) {
      live.current.energy = Math.min(1.8, live.current.energy + pulseStrength);
    }
  }, [pulseKey, pulseStrength]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const css = getComputedStyle(document.documentElement);
    const accent = css.getPropertyValue("--signal").trim() || "#f0503c";
    const ink = css.getPropertyValue("--fg").trim() || "#eceae4";

    const buffers = LANES.map(() => new Float32Array(SAMPLES));
    let head = 0;
    let t = 0;
    let beat = 0;
    let breathPhase = 0;
    let drift = 0;
    let gridOffset = 0;
    let width = 0;
    let height = 0;
    let raf = 0;
    let visible = true;

    const sample = () => {
      const s = live.current;
      const speed = s.scanning ? 2.4 : 1;
      const dt = 0.016 * speed;
      t += dt;
      const agitation = 0.15 + s.tension * 0.85 + s.energy * 0.6;
      const noise = (k: number) => (Math.random() - 0.5) * k * (s.scanning ? 3 : 1);

      // Accumulate phase so a tension change bends the wave instead of jumping it.
      breathPhase += dt * (0.8 + s.tension * 0.9);
      const breath = Math.sin(breathPhase) * (0.22 + agitation * 0.28) + noise(0.03);

      beat += dt * (1 + s.tension * 1.2 + s.energy * 0.9);
      const ph = beat % 1;
      let pulse = noise(0.04 * (1 + agitation));
      if (ph < 0.05) pulse += Math.sin((ph / 0.05) * Math.PI) * (0.5 + agitation * 0.45);
      else if (ph < 0.1) pulse -= Math.sin(((ph - 0.05) / 0.05) * Math.PI) * 0.22;

      drift += (s.energy * 0.9 + s.tension * 0.3 - drift) * 0.02;
      const skin = -0.4 + drift * 0.85 + Math.sin(t * 0.21) * 0.08 + noise(0.02);

      buffers[0]![head] = clamp(breath);
      buffers[1]![head] = clamp(pulse);
      buffers[2]![head] = clamp(skin);
      head = (head + 1) % SAMPLES;
      s.energy *= 0.985;
      gridOffset += 1;
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const needleX = width * 0.86;
      const step = needleX / (SAMPLES - 1);
      const cell = 28;

      // Scrolling chart paper
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(236,234,228,0.045)";
      ctx.beginPath();
      const shift = (gridOffset * step) % cell;
      for (let x = needleX - shift; x > 0; x -= cell) {
        ctx.moveTo(Math.round(x) + 0.5, 0);
        ctx.lineTo(Math.round(x) + 0.5, height);
      }
      for (let y = cell; y < height; y += cell) {
        ctx.moveTo(0, Math.round(y) + 0.5);
        ctx.lineTo(needleX, Math.round(y) + 0.5);
      }
      ctx.stroke();

      const laneH = height / LANES.length;
      LANES.forEach((_, lane) => {
        const buf = buffers[lane]!;
        const mid = laneH * (lane + 0.5);
        const amp = laneH * 0.36;
        const isPulse = lane === 1;

        ctx.beginPath();
        let y = mid;
        for (let i = 0; i < SAMPLES; i++) {
          const v = buf[(head + i) % SAMPLES]!;
          y = mid - v * amp;
          const x = i * step;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = isPulse ? accent : ink;
        ctx.globalAlpha = isPulse ? 1 : 0.42;
        ctx.lineWidth = isPulse ? 1.75 : 1.2;
        ctx.lineJoin = "round";
        ctx.stroke();

        // Pen tip
        ctx.globalAlpha = 1;
        ctx.fillStyle = isPulse ? accent : ink;
        ctx.beginPath();
        ctx.arc(needleX, y, isPulse ? 3.2 : 2.2, 0, Math.PI * 2);
        ctx.fill();
      });

      // Needle rail
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(236,234,228,0.14)";
      ctx.beginPath();
      ctx.moveTo(Math.round(needleX) + 0.5, 0);
      ctx.lineTo(Math.round(needleX) + 0.5, height);
      ctx.stroke();
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    for (let i = 0; i < SAMPLES; i++) sample();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const io = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
    });
    io.observe(canvas);

    const frame = () => {
      if (visible) {
        sample();
        draw();
      }
      raf = requestAnimationFrame(frame);
    };
    if (!reduce) raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <div className={`relative ${className}`}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Live polygraph trace with breath, pulse and skin response channels"
        className="absolute inset-0 h-full w-full"
      />
      <div className="pointer-events-none absolute inset-y-0 left-3 flex flex-col">
        {LANES.map((lane) => (
          <span
            key={lane}
            className="flex flex-1 items-start pt-1.5"
          >
            <span className="rounded bg-lab-sunk/85 px-1 font-mono text-[10px] text-fg-faint">{lane}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
