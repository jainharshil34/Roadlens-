import React, { useRef } from "react";

export function useRipple() {
  const ref = useRef<HTMLElement | null>(null);

  const onMouseDown = (e: React.MouseEvent<HTMLElement>) => {
    const el = ref.current || e.currentTarget;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 2;
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;

    const rippleSpan = document.createElement("span");
    rippleSpan.className = "glass-ripple";
    rippleSpan.style.width = `${size}px`;
    rippleSpan.style.height = `${size}px`;
    rippleSpan.style.left = `${x}px`;
    rippleSpan.style.top = `${y}px`;

    // Ensure the target element is styled with relative positioning
    const originalPosition = window.getComputedStyle(el).position;
    if (!originalPosition || originalPosition === "static") {
      el.style.position = "relative";
    }
    el.style.overflow = "hidden";

    el.appendChild(rippleSpan);

    setTimeout(() => {
      rippleSpan.remove();
    }, 600);
  };

  return { ref, onMouseDown };
}
