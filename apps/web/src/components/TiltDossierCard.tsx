"use client";

import React, { useRef, useState } from "react";

interface TiltDossierCardProps {
  children: React.ReactNode;
  className?: string;
}

export default function TiltDossierCard({
  children,
  className = ""
}: TiltDossierCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [transformStyle, setTransformStyle] = useState(
    "perspective(1100px) rotateX(0deg) rotateY(0deg)"
  );
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, opacity: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;

    const rotateY = (relX - 0.5) * 7; // subtle clinical 3D tilt
    const rotateX = (0.5 - relY) * 7;

    setTransformStyle(
      `perspective(1100px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`
    );
    setGlarePos({
      x: Math.round(relX * 100),
      y: Math.round(relY * 100),
      opacity: 0.12
    });
  };

  const handleMouseLeave = () => {
    setTransformStyle("perspective(1100px) rotateX(0deg) rotateY(0deg)");
    setGlarePos((prev) => ({ ...prev, opacity: 0 }));
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: transformStyle,
        transition: "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)"
      }}
      className={`relative rounded-2xl forensic-panel overflow-hidden ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: glarePos.opacity,
          background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(56, 189, 248, 0.45), transparent 55%)`
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
