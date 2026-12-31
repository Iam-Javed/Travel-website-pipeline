"use client";
import { useEffect, useRef, type RefObject } from "react";

/** A bottom sheet that follows the finger. It writes transforms straight to the element, so dragging renders nothing. */
export function useSheet(ref: RefObject<HTMLElement | null>, handle: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  const latest = useRef(close);
  useEffect(() => { latest.current = close; });
  useEffect(() => {
    const sheet = ref.current, grip = handle.current;
    if (!open || !sheet || !grip) return;
    let from = 0, at = 0, time = 0, id = -1;
    const down = (e: PointerEvent) => {
      if ((e.target as Element).closest("button, a, input, select")) return;
      id = e.pointerId; from = e.clientY; at = 0; time = e.timeStamp;
      grip.setPointerCapture(id); sheet.style.transition = "none";
    };
    const move = (e: PointerEvent) => { if (e.pointerId === id) { at = Math.max(0, e.clientY - from); sheet.style.transform = `translateY(${at}px)`; } };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1; sheet.style.transition = ""; sheet.style.transform = "";
      if (at > sheet.offsetHeight / 3 || (at > 40 && at / (e.timeStamp - time) > 0.6)) latest.current();
    };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") latest.current(); };
    grip.addEventListener("pointerdown", down); grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", up); grip.addEventListener("pointercancel", up); document.addEventListener("keydown", key);
    return () => {
      grip.removeEventListener("pointerdown", down); grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", up); grip.removeEventListener("pointercancel", up); document.removeEventListener("keydown", key);
      sheet.style.transition = ""; sheet.style.transform = "";
    };
  }, [open, ref, handle]);
}
