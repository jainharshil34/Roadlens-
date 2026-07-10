"use client";

import React from "react";
import { riskLabel, riskOpacity } from "@/utils/format";

interface RiskBadgeProps {
  score?: number;
  label?: "VERY_HIGH" | "HIGH" | "MEDIUM" | "LOW";
  className?: string;
}

export function RiskBadge({ score, label, className = "" }: RiskBadgeProps) {
  const resolvedLabel = label || (score !== undefined ? riskLabel(score) : "LOW");
  const colorClass = riskOpacity(resolvedLabel);

  const cleanLabel = resolvedLabel.replace("_", " ");

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border select-none ${colorClass} ${className}`}
    >
      {cleanLabel}
    </span>
  );
}
export default RiskBadge;
