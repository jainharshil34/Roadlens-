"use client";

import React from "react";

export function SkeletonRow({ className = "" }: { className?: string }) {
  return (
    <div className={`w-full py-4 px-6 border-b border-white/5 flex items-center justify-between gap-4 overflow-hidden relative select-none pointer-events-none ${className}`}>
      <div className="flex items-center gap-4 flex-1">
        {/* Leading bullet circle */}
        <div className="w-8 h-8 skeleton rounded-full shrink-0" />
        {/* Name and desc */}
        <div className="flex flex-col gap-1.5 flex-1">
          <div className="w-1/4 h-3.5 skeleton rounded" />
          <div className="w-1/2 h-2.5 skeleton rounded" />
        </div>
      </div>
      {/* Risk indicator */}
      <div className="w-16 h-6 skeleton rounded-full shrink-0" />
      {/* End stats */}
      <div className="w-12 h-4 skeleton rounded shrink-0" />
    </div>
  );
}
export default SkeletonRow;
