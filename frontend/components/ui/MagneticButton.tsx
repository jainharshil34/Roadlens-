"use client";

import React from "react";
import { motion } from "framer-motion";
import { useMagnetic } from "@/hooks/useMagnetic";
import { useParticleBurst } from "@/hooks/useParticleBurst";
import { useRipple } from "@/hooks/useRipple";

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  className?: string;
  triggerBurst?: boolean;
}

export function MagneticButton({
  children,
  className = "",
  triggerBurst = true,
  onClick,
  ...props
}: MagneticButtonProps) {
  const { ref: magneticRef, motionProps } = useMagnetic(80, 0.35);
  const { burst } = useParticleBurst();
  const { ref: rippleRef, onMouseDown } = useRipple();

  const handleRef = (node: HTMLButtonElement | null) => {
    magneticRef.current = node;
    rippleRef.current = node;
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (triggerBurst) {
      burst(e.clientX, e.clientY);
    }
    if (onClick) {
      onClick(e);
    }
  };

  return (
    <motion.button
      ref={handleRef}
      onMouseDown={onMouseDown}
      onClick={handleClick}
      className={`glass-ripple-container glass active:scale-95 transition-all select-none duration-150 rounded-full px-6 py-2.5 font-medium border border-white/10 hover:border-white/20 text-white flex items-center justify-center gap-2 outline-none cursor-none ${className}`}
      {...motionProps}
      {...(props as any)}
    >
      <span className="relative z-10">{children}</span>
    </motion.button>
  );
}
export default MagneticButton;
