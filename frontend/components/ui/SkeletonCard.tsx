"use client";

import React from "react";

export function SkeletonCard({ className = "" }: { className?: string }) {
  return (
    <div className={`glass p-6 rounded-3xl flex flex-col gap-4 overflow-hidden relative select-none pointer-events-none ${className}`}>
      {/* Title block */}
      <div className="w-1/3 h-5 skeleton rounded-lg" />
      {/* Visual divider */}
      <div className="w-full h-px bg-white/5 my-1" />
      {/* Description lines */}
      <div className="flex flex-col gap-2">
        <div className="w-full h-3 skeleton rounded" />
        <div className="w-5/6 h-3 skeleton rounded" />
        <div className="w-2/3 h-3 skeleton rounded" />
      </div>
      {/* Bottom element */}
      <div className="flex justify-between items-center mt-4">
        <div className="w-16 h-6 skeleton rounded-full" />
        <div className="w-24 h-4 skeleton rounded" />
      </div>
    </div>
  );
}
export default SkeletonCard;
