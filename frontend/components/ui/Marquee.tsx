"use client";

import React from "react";

interface MarqueeProps {
  items?: string[];
  className?: string;
}

const DEFAULT_ITEMS = [
  "🛣 Failure Intelligence Engine",
  "⚠ Recurring Pattern Detection",
  "📊 Budget Efficiency Index (BEI)",
  "🔍 Contractor Collusion Flags",
  "🌧 Monsoon Correlation Analysis",
  "🤖 Autonomous Road Surface Scanner",
  "⚖ Accountability Auditing Portal",
];

export function Marquee({ items = DEFAULT_ITEMS, className = "" }: MarqueeProps) {
  // Duplicate the list to ensure seamless looping without empty space
  const doubledItems = [...items, ...items, ...items];

  return (
    <div className={`w-full py-2.5 overflow-hidden glass rounded-full select-none ${className}`}>
      <div className="marquee-container relative flex overflow-x-hidden">
        <div className="marquee-track flex gap-12 text-sm font-medium tracking-wide uppercase text-zinc-400">
          {doubledItems.map((item, idx) => (
            <div key={idx} className="flex items-center gap-12 shrink-0">
              <span>{item}</span>
              <span className="text-zinc-600 font-bold font-serif">·</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
export default Marquee;
