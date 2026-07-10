import { useEffect, useRef, useState, CSSProperties } from "react";

export function useTilt(intensity = 14) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [style, setStyle] = useState<CSSProperties>({
    transform: "perspective(800px) rotateX(0deg) rotateY(0deg) scale(1)",
    transition: "transform 0.4s ease",
    willChange: "transform",
    transformStyle: "preserve-3d",
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Check if the current device is touch-based
    const isMobile = window.matchMedia("(pointer: coarse)").matches;
    if (isMobile) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width; // 0 -> 1
      const y = (e.clientY - rect.top) / rect.height; // 0 -> 1

      const rotateX = (y - 0.5) * -intensity;
      const rotateY = (x - 0.5) * intensity;

      setStyle({
        transform: `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`,
        transition: "none",
        willChange: "transform",
        transformStyle: "preserve-3d",
      });
    };

    const handleMouseLeave = () => {
      setStyle({
        transform: "perspective(800px) rotateX(0deg) rotateY(0deg) scale(1)",
        transition: "transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)",
        willChange: "transform",
        transformStyle: "preserve-3d",
      });
    };

    el.addEventListener("mousemove", handleMouseMove);
    el.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      el.removeEventListener("mousemove", handleMouseMove);
      el.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [intensity]);

  return { ref, style };
}
