"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export function AnimatedNumber({
  value,
  decimals = 0,
  durationMs = 700,
  className = "",
}) {
  const safeValue = Number(value || 0);
  const previousValue = useRef(safeValue);
  const [display, setDisplay] = useState(safeValue);

  useEffect(() => {
    const start = performance.now();
    const from = previousValue.current;
    const delta = safeValue - from;

    let frameId = null;
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - (1 - progress) * (1 - progress);
      setDisplay(from + delta * eased);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        previousValue.current = safeValue;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => {
      if (frameId) {
        cancelAnimationFrame(frameId);
      }
    };
  }, [durationMs, safeValue]);

  const text = useMemo(() => display.toFixed(decimals), [decimals, display]);

  return <span className={`tabular-nums ${className}`}>{text}</span>;
}
