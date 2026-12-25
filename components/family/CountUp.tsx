"use client";

import { useEffect, useRef, useState } from "react";

const TICK_MS = 900;

/**
 * A number that ticks up to its new value when it changes, with a small
 * bump, so a call you have just counted is seen to count.
 */
export function CountUp({ value, className = "" }: { value: number; className?: string }) {
  const [shown, setShown] = useState(value);
  const [bumped, setBumped] = useState(false);
  const from = useRef(value);

  useEffect(() => {
    if (from.current === value) return;
    const start = from.current;
    const began = performance.now();
    let frame = requestAnimationFrame(function step(now: number) {
      const progress = Math.min(1, (now - began) / TICK_MS);
      const eased = 1 - (1 - progress) ** 3;
      setShown(Math.round(start + (value - start) * eased));
      setBumped(true);
      if (progress < 1) frame = requestAnimationFrame(step);
      else from.current = value;
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <span key={bumped ? value : "first"} className={`${bumped ? "count-bump" : ""} ${className}`}>
      {shown}
    </span>
  );
}
