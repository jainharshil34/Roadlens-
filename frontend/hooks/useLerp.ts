import { useEffect, useRef, useState } from "react";

export function useLerp(targetValue: number, factor = 0.12) {
  const [currentValue, setCurrentValue] = useState(targetValue);
  const currentRef = useRef(targetValue);

  useEffect(() => {
    let animationId: number;

    const tick = () => {
      const diff = targetValue - currentRef.current;
      if (Math.abs(diff) > 0.01) {
        currentRef.current += diff * factor;
        setCurrentValue(currentRef.current);
        animationId = requestAnimationFrame(tick);
      } else {
        currentRef.current = targetValue;
        setCurrentValue(targetValue);
      }
    };

    tick();
    return () => cancelAnimationFrame(animationId);
  }, [targetValue, factor]);

  return currentValue;
}
