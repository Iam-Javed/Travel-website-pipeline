"use client";
import { useEffect, useRef } from "react";
import { inr } from "@/lib/format";
/** An amount that rolls to its new value. Writes text directly, so nothing re-renders while it moves. */
export function Rolling({ value }: { value: number }) {
  const el = useRef<HTMLSpanElement>(null), shown = useRef(value);
  useEffect(() => {
    const from = shown.current;
    if (from === value || !el.current) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { shown.current = value; el.current.textContent = inr(value); return; }
    let id = 0, start = 0;
    const step = (t: number) => {
      start ||= t;
      const k = Math.min(1, (t - start) / 420), e = 1 - (1 - k) ** 4;
      shown.current = Math.round(from + (value - from) * e);
      if (el.current) el.current.textContent = inr(shown.current);
      if (k < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [value]);
  return <><span ref={el} aria-hidden="true" suppressHydrationWarning>{inr(value)}</span><span className="sr">{inr(value)}</span></>;
}
