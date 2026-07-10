"use client";

import React from "react";
import { TiltCard } from "./TiltCard";
import { useCountUp } from "@/hooks/useCountUp";

interface StatCardProps {
  title: string;
  value?: number | null;
  icon: React.ReactNode;
  description?: string;
  isINR?: boolean;
  trend?: string;
  className?: string;
}

export function StatCard({
  title,
  value,
  icon,
  description,
  isINR = false,
  trend,
  className = "",
}: StatCardProps) {
  const safeValue =
    typeof value === "number" && Number.isFinite(value) ? value : 0;
  const animatedValue = useCountUp(safeValue, 1500, 100);

  const displayValue = isINR
    ? animatedValue >= 10000000
      ? `₹${(animatedValue / 10000000).toFixed(1)}Cr`
      : animatedValue >= 100000
      ? `₹${(animatedValue / 100000).toFixed(0)}L`
      : `₹${(animatedValue ?? 0).toLocaleString()}`
    : (animatedValue ?? 0).toLocaleString();

  return (
    <TiltCard className={`p-6 select-none ${className}`} intensity={10}>
      <div className="flex justify-between items-start">
        <span className="text-sm font-sans tracking-wide font-medium text-zinc-500 uppercase">
          {title}
        </span>
        <div className="text-zinc-400 p-1.5 glass rounded-lg">{icon}</div>
      </div>
      <div className="mt-4 flex flex-col gap-1">
        <span className="text-3xl font-bold font-sans tracking-tight text-white shimmer-text">
          {displayValue}
        </span>
        {(trend || description) && (
          <div className="flex items-center gap-2 text-xs mt-1">
            {trend && <span className="text-zinc-400 font-medium">{trend}</span>}
            {description && <span className="text-zinc-500">{description}</span>}
          </div>
        )}
      </div>
    </TiltCard>
  );
}
export default StatCard;
