"use client";

import React from "react";
import { motion } from "framer-motion";
import { useCountUp } from "@/hooks/useCountUp";
import { EASE_OUT } from "@/lib/animations";

interface RadialProgressProps {
  score: number;
  size?: number; // width & height of outer box
  strokeWidth?: number;
  showText?: boolean;
}

export function RadialProgress({
  score,
  size = 120,
  strokeWidth = 8,
  showText = true,
}: RadialProgressProps) {
  const animatedScore = useCountUp(score, 1400, 300);

  // SVG dimensions
  const center = size / 2;
  const radius = center - strokeWidth;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - score / 100);

  return (
    <div
      style={{ width: size, height: size }}
      className="relative flex items-center justify-center select-none"
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90 transform"
      >
        {/* Background Track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="transparent"
          stroke="rgba(255, 255, 255, 0.03)"
          strokeWidth={strokeWidth}
        />
        {/* Animated Progress Ring */}
        <motion.circle
          cx={center}
          cy={center}
          r={radius}
          fill="transparent"
          stroke="rgba(255, 255, 255, 0.85)"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeLinecap="round"
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.4, ease: EASE_OUT, delay: 0.2 }}
        />
      </svg>
      {/* Center Label (optional) */}
      {showText && (
        <div className="absolute flex flex-col items-center justify-center">
          <span className="text-2xl font-bold font-sans tracking-tighter text-white">
            {animatedScore}
          </span>
          <span className="text-[10px] text-zinc-500 font-medium tracking-wide uppercase">
            Score
          </span>
        </div>
      )}
    </div>
  );
}
export default RadialProgress;
