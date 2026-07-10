"use client";

import React from "react";

export function SkeletonStat({ className = "" }: { className?: string }) {
  return (
    <div className={`glass p-6 rounded-3xl flex flex-col gap-3 overflow-hidden relative select-none pointer-events-none ${className}`}>
      {/* Icon block & title */}
      <div className="flex justify-between items-center">
        <div className="w-1/3 h-4 skeleton rounded-md" />
        <div className="w-6 h-6 skeleton rounded-md shrink-0" />
      </div>
      {/* Giant figure */}
      <div className="w-2/3 h-8 skeleton rounded-lg mt-2" />
      {/* Growth/Trend */}
      <div className="w-24 h-3.5 skeleton rounded-md mt-1" />
    </div>
  );
}
export default SkeletonStat;
