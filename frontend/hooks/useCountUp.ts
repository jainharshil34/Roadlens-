import { useEffect, useState } from "react";

const easeOutExpo = (t: number) => {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
};

export function useCountUp(target: number, duration = 1500, delay = 0) {
  const safeTarget =
    typeof target === "number" && Number.isFinite(target) ? target : 0;
  const [value, setValue] = useState(0);

  useEffect(() => {
    let startTimestamp: number | null = null;
    let timeoutId: number;
    let animationId: number;

    const run = () => {
      const step = (timestamp: number) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        const easedProgress = easeOutExpo(progress);
        setValue(Math.floor(easedProgress * safeTarget));

        if (progress < 1) {
          animationId = requestAnimationFrame(step);
        } else {
          setValue(safeTarget);
        }
      };
      animationId = requestAnimationFrame(step);
    };

    if (delay > 0) {
      timeoutId = window.setTimeout(run, delay);
    } else {
      run();
    }

    return () => {
      clearTimeout(timeoutId);
      cancelAnimationFrame(animationId);
    };
  }, [safeTarget, duration, delay]);

  return value;
}
