"use client";

import React from "react";
import { useTilt } from "@/hooks/useTilt";
import { useRipple } from "@/hooks/useRipple";

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
  glassTier?: "glass" | "glass-strong";
  alwaysTrace?: boolean;
}

export function GlassCard({
  children,
  className = "",
  intensity = 10,
  glassTier = "glass",
  alwaysTrace = false,
  onMouseDown,
  ...props
}: GlassCardProps) {
  const { ref: tiltRef, style: tiltStyle } = useTilt(intensity);
  const { ref: rippleRef, onMouseDown: handleRipple } = useRipple();

  const handleRef = (node: HTMLDivElement | null) => {
    tiltRef.current = node;
    rippleRef.current = node;
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    handleRipple(e);
    if (onMouseDown) {
      onMouseDown(e);
    }
  };

  const glassClass = glassTier === "glass-strong" ? "glass-strong" : "glass";
  const traceClass = alwaysTrace ? "border-trace-always" : "border-trace";

  return (
    <div
      ref={handleRef}
      style={tiltStyle}
      onMouseDown={handleMouseDown}
      className={`rounded-3xl p-6 glass-ripple-container ${glassClass} ${traceClass} select-none isolation-isolate cursor-none ${className}`}
      {...props}
    >
      <div style={{ transform: "translateZ(20px)", transformStyle: "preserve-3d" }} className="w-full h-full">
        {children}
      </div>
    </div>
  );
}
export default GlassCard;
