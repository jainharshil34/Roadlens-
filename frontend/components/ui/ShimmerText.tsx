"use client";

import React from "react";

interface ShimmerTextProps {
  text: string;
  className?: string;
  as?: "h1" | "h2" | "h3" | "h4" | "span" | "p";
}

export function ShimmerText({ text, className = "", as = "span" }: ShimmerTextProps) {
  const Component = as;
  return (
    <Component className={`shimmer-text font-semibold ${className}`}>
      {text}
    </Component>
  );
}
export default ShimmerText;
