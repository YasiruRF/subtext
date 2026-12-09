"use client";

import { useEffect, useRef } from "react";

interface PressureMapProps {
  /** 0 = high pressure, clear skies. 1 = hurricane. */
  tension: number;
  /** Increment to drop a pressure ripple onto the map. */
  pulseKey?: number;
  pulseStrength?: number;
  /** Fast weather while the engine works. */
  scanning?: boolean;
  className?: string;
}

const CELL = 16;
const LEVELS = [-1.1, -0.8, -0.5, -0.2, 0.1, 0.4, 0.7];
const RADAR_FLOOR = -0.55;
const FPS_INTERVAL = 1000 / 30; // ponytail: 30fps cap keeps the contour pass cheap; raise if it ever looks choppy.

interface Ripple {
  x: number;
  y: number;
  born: number;
  amp: number;
}

/**
 * Live isobar weather map. A pressure field is sampled on a coarse grid,
 * contoured with marching squares, and storm lows deepen with tension.
 * The cursor is a small low-pressure system of its own.
 */
export default function PressureMap({
  tension,
  pulseKey = 0,
  pulseStrength = 0.9,
  scanning = false,
  className = ""
}: PressureMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef({
    tension,
    scanning,
    energy: 0,
    px: -9,
    py: -9,
    ripples: [] as Ripple[],
    t: 0
  });

  useEffect(() => {
    live.current.tension = tension;
    live.current.scanning = scanning;
  }, [tension, scanning]);

  useEffect(() => {
    if (pulseKey <= 0) return;
    const s = live.current;
    s.energy = Math.min(1.6, s.energy + pulseStrength * 0.6);
    s.ripples.push({
      x: s.px > -1 ? s.px : 0.45 + Math.random() * 0.4,
      y: s.py > -1 ? s.py : 0.25 + Math.random() * 0.5,
      born: s.t,
      amp: pulseStrength
    });
    if (s.ripples.length > 6) s.ripples.shift();
  }, [pulseKey, pulseStrength]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const css = getComputedStyle(document.documentElement);
    const storm = css.getPropertyValue("--signal").trim() || "#ff5b2e";
    const ink = css.getPropertyValue("--fg").trim() || "#e8edf3";

    const cells = [
      { x: 0.74, y: 0.36, r: 0.2, ox: 0.06, oy: 0.05, sp: 0.11 },
      { x: 0.32, y: 0.74, r: 0.16, ox: 0.08, oy: 0.04, sp: 0.07 },
      { x: 0.58, y: 0.82, r: 0.13, ox: 0.05, oy: 0.06, sp: 0.13 }
    ];

    let w = 0;
    let h = 0;
    let cols = 0;
    let rows = 0;
    let field = new Float32Array(0);
    let raf = 0;
    let last = 0;
    let visible = true;

    const sample = (x: number, y: number, aspect: number) => {
      const s = live.current;
      const t = s.t;
      let v =
        0.35 * Math.sin(x * 3.1 + t * 0.15) * Math.cos(y * 2.7 - t * 0.11) +
        0.25 * Math.sin((x + y) * 4.3 + t * 0.21) +
        0.15 * Math.cos(x * 7.1 - y * 5.3 - t * 0.3);

      const depth = 0.35 + s.tension * 1.5 + s.energy * 0.5;
      for (const c of cells) {
        const cx = c.x + Math.sin(t * c.sp) * c.ox;
        const cy = c.y + Math.cos(t * c.sp * 1.3) * c.oy;
        const dx = (x - cx) * aspect;
        const dy = y - cy;
        v -= depth * Math.exp(-(dx * dx + dy * dy) / (c.r * c.r));
      }

      if (s.px > -1) {
        const dx = (x - s.px) * aspect;
        const dy = y - s.py;
        v -= 0.55 * Math.exp(-(dx * dx + dy * dy) / 0.01);
      }

      for (const r of s.ripples) {
        const age = t - r.born;
        if (age > 6) continue;
        const dx = (x - r.x) * aspect;
        const dy = y - r.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        v += Math.sin((d - age * 0.22) * 34) * Math.exp(-age * 0.9) * Math.exp(-d * 3.5) * 0.45 * r.amp;
      }
      return v;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / CELL);
      rows = Math.ceil(h / CELL);
      field = new Float32Array((cols + 1) * (rows + 1));
      render();
    };

    const render = () => {
      if (!w || !h) return;
      const aspect = w / h;
      const stride = cols + 1;

      for (let j = 0; j <= rows; j++) {
        for (let i = 0; i <= cols; i++) {
          field[j * stride + i] = sample(i / cols, j / rows, aspect);
        }
      }

      ctx.clearRect(0, 0, w, h);

      // Radar returns: chunky cells, alpha bucketed to keep fillStyle swaps low.
      ctx.fillStyle = storm;
      for (let bucket = 1; bucket <= 4; bucket++) {
        ctx.globalAlpha = bucket * 0.09;
        ctx.beginPath();
        for (let j = 0; j < rows; j++) {
          for (let i = 0; i < cols; i++) {
            const v =
              (field[j * stride + i]! +
                field[j * stride + i + 1]! +
                field[(j + 1) * stride + i]! +
                field[(j + 1) * stride + i + 1]!) /
              4;
            if (v >= RADAR_FLOOR) continue;
            const b = Math.min(4, 1 + Math.floor((RADAR_FLOOR - v) / 0.18));
            if (b !== bucket) continue;
            ctx.rect(i * CELL + 2, j * CELL + 2, CELL - 4, CELL - 4);
          }
        }
        ctx.fill();
      }

      // Isobars via marching squares.
      ctx.lineWidth = 1;
      ctx.lineJoin = "round";
      LEVELS.forEach((L, li) => {
        ctx.beginPath();
        for (let j = 0; j < rows; j++) {
          for (let i = 0; i < cols; i++) {
            const a = field[j * stride + i]!;
            const b = field[j * stride + i + 1]!;
            const c = field[(j + 1) * stride + i + 1]!;
            const d = field[(j + 1) * stride + i]!;
            const idx = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (c > L ? 2 : 0) | (d > L ? 1 : 0);
            if (idx === 0 || idx === 15) continue;
            const x = i * CELL;
            const y = j * CELL;
            const top = (): [number, number] => [x + (CELL * (L - a)) / (b - a), y];
            const right = (): [number, number] => [x + CELL, y + (CELL * (L - b)) / (c - b)];
            const bottom = (): [number, number] => [x + (CELL * (L - d)) / (c - d), y + CELL];
            const left = (): [number, number] => [x, y + (CELL * (L - a)) / (d - a)];
            const seg = (p: [number, number], q: [number, number]) => {
              ctx.moveTo(p[0], p[1]);
              ctx.lineTo(q[0], q[1]);
            };
            switch (idx) {
              case 1: case 14: seg(left(), bottom()); break;
              case 2: case 13: seg(bottom(), right()); break;
              case 3: case 12: seg(left(), right()); break;
              case 4: case 11: seg(top(), right()); break;
              case 6: case 9: seg(top(), bottom()); break;
              case 7: case 8: seg(left(), top()); break;
              case 5: seg(left(), top()); seg(bottom(), right()); break;
              case 10: seg(top(), right()); seg(left(), bottom()); break;
            }
          }
        }
        const isStormLine = li <= 1;
        ctx.strokeStyle = isStormLine ? storm : ink;
        ctx.globalAlpha = isStormLine ? 0.85 : li === 3 ? 0.32 : 0.16;
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible || now - last < FPS_INTERVAL) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const s = live.current;
      s.t += dt * (s.scanning ? 4 : 1);
      s.energy *= 0.97;
      render();
    };

    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      live.current.px = (e.clientX - rect.left) / rect.width;
      live.current.py = (e.clientY - rect.top) / rect.height;
    };
    const onLeave = () => {
      live.current.px = -9;
      live.current.py = -9;
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
    });
    io.observe(canvas);
    resize();

    if (!reduce) {
      window.addEventListener("pointermove", onPointer, { passive: true });
      document.addEventListener("pointerleave", onLeave);
      raf = requestAnimationFrame(frame);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
    />
  );
}
