"use client";

import React from "react";
import { useTilt } from "@/hooks/useTilt";

interface TiltCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
  glassTier?: "glass" | "glass-strong";
  alwaysTrace?: boolean;
}

export function TiltCard({
  children,
  className = "",
  intensity = 14,
  glassTier = "glass",
  alwaysTrace = false,
  ...props
}: TiltCardProps) {
  const { ref, style } = useTilt(intensity);

  const glassClass = glassTier === "glass-strong" ? "glass-strong" : "glass";
  const traceClass = alwaysTrace ? "border-trace-always" : "border-trace";

  return (
    <div
      ref={ref}
      style={style}
      className={`rounded-2xl relative overflow-hidden transition-all duration-300 ${glassClass} ${traceClass} select-none isolation-isolate ${className}`}
      {...props}
    >
      {/* 3D Depth Layer */}
      <div style={{ transform: "translateZ(20px)", transformStyle: "preserve-3d" }} className="w-full h-full">
        {children}
      </div>
    </div>
  );
}
export default TiltCard;
