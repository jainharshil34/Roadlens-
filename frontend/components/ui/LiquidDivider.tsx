"use client";

import React from "react";
import { motion } from "framer-motion";

interface LiquidDividerProps {
  className?: string;
  fill?: string;
  height?: number;
}

export function LiquidDivider({
  className = "",
  fill = "rgba(255, 255, 255, 0.02)",
  height = 60,
}: LiquidDividerProps) {
  return (
    <div className={`w-full overflow-hidden select-none pointer-events-none ${className}`} style={{ height }}>
      <svg
        viewBox="0 0 1000 80"
        width="100%"
        height="100%"
        preserveAspectRatio="none"
        className="block"
      >
        <motion.path
          d="M0,40 C150,80 350,0 500,40 C650,80 850,0 1000,40 L1000,0 L0,0 Z"
          animate={{
            d: [
              "M0,40 C150,80 350,0 500,40 C650,80 850,0 1000,40 L1000,0 L0,0 Z",
              "M0,20 C200,60 300,10 500,30 C700,50 800,10 1000,20 L1000,0 L0,0 Z",
              "M0,40 C150,80 350,0 500,40 C650,80 850,0 1000,40 L1000,0 L0,0 Z",
            ],
          }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          fill={fill}
        />
      </svg>
    </div>
  );
}
export default LiquidDivider;
