"use client";
import { useEffect, useRef, useState, ViewTransition } from "react";
import type { Shot } from "@/lib/photos";
import { Icon } from "./icon";
import { Photo } from "./photo";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Swiping is the phone's own scrolling, snapped to each photo, so it always follows the finger. Tap to fill the screen. */
export function Gallery({ slug, photos }: { slug: string; photos: Shot[] }) {
  const strip = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [full, setFull] = useState(false);
  const go = (i: number) => strip.current?.scrollTo({ left: i * strip.current.clientWidth, behavior: calm() ? "auto" : "smooth" });
  const many = photos.length > 1;
  return (
    <>
      <ViewTransition name={`place-${slug}`} share="photo-move" default="none">
        <div className="strip" ref={strip} tabIndex={many ? 0 : undefined} role={many ? "region" : undefined} aria-label={many ? "Photos" : undefined} onClick={() => setFull(true)}
          onScroll={(e) => { const i = Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth); if (i !== at) setAt(i); }}>
          {photos.map((p, i) => <Photo key={p.src} photo={p} sizes="100vw" first={i === 0} />)}
        </div>
      </ViewTransition>
      <div className="wrap hero-bar"><div className="controls">
        {many && <><button onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous photo"><Icon name="left" /></button>
          <span className="ticks-row" aria-hidden="true">{photos.map((p, i) => <i key={p.src} className={i === at ? "on" : ""} />)}</span>
          <button onClick={() => go(at + 1)} disabled={at === photos.length - 1} aria-label="Next photo"><Icon name="right" /></button></>}
        <button onClick={() => setFull(true)} aria-label="View full screen"><Icon name="grow" /></button>
      </div></div>
      {full && <Lightbox photos={photos} start={at} close={(i) => { setFull(false); strip.current?.scrollTo({ left: i * strip.current.clientWidth }); }} />}
    </>
  );
}

/** Full screen. Swipe between photos, pinch or double-tap to zoom, drag down to close. Movement is written straight to the picture. */
function Lightbox({ photos, start, close }: { photos: Shot[]; start: number; close: (at: number) => void }) {
  const box = useRef<HTMLDialogElement>(null), strip = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(start);
  const done = useRef(close), index = useRef(start);
  useEffect(() => { done.current = close; index.current = at; });
  useEffect(() => {
    const d = box.current!, s = strip.current!;
    d.showModal(); s.scrollLeft = start * s.clientWidth;
    const fingers = new Map<number, { x: number; y: number }>();
    let scale = 1, x = 0, y = 0, gap = 0, first = { x: 0, y: 0 }, base = { x: 0, y: 0, scale: 1 }, tap = 0, frame = 0, pull = 0;
    const pic = () => s.children[index.current] as HTMLElement;
    const draw = (ease = false) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const p = pic(); if (!p) return;
        p.style.transition = ease ? "transform .42s cubic-bezier(.32,.72,0,1)" : "none";
        p.style.transform = scale === 1 && !pull ? "" : `translate3d(${x}px, ${y + pull}px, 0) scale(${scale * (1 - Math.min(pull, 400) / 1600)})`;
        d.style.setProperty("--dim", String(1 - Math.min(pull, 400) / 500));
      });
      s.style.overflowX = scale > 1 ? "hidden" : "";
    };
    const hold = () => { const m = ((scale - 1) * s.clientWidth) / 2, k = ((scale - 1) * s.clientHeight) / 2; x = Math.max(-m, Math.min(m, x)); y = Math.max(-k, Math.min(k, y)); };
    const reset = () => { scale = 1; x = y = pull = 0; draw(true); };
    const down = (e: PointerEvent) => {
      if ((e.target as Element).closest("button")) return;
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const f = [...fingers.values()];
      base = { x, y, scale }; first = f.length > 1 ? { x: (f[0].x + f[1].x) / 2, y: (f[0].y + f[1].y) / 2 } : f[0];
      if (f.length > 1) gap = Math.hypot(f[0].x - f[1].x, f[0].y - f[1].y);
      if (f.length === 1) {
        if (e.timeStamp - tap < 300) { if (scale > 1) reset(); else { scale = 2.5; x = (s.clientWidth / 2 - e.clientX) * 1.5; y = (s.clientHeight / 2 - e.clientY) * 1.5; hold(); draw(true); } tap = 0; } else tap = e.timeStamp;
      }
    };
    const move = (e: PointerEvent) => {
      if (!fingers.has(e.pointerId)) return;
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const f = [...fingers.values()];
      if (f.length > 1) {
        const mx = (f[0].x + f[1].x) / 2, my = (f[0].y + f[1].y) / 2;
        scale = Math.max(1, Math.min(5, base.scale * (Math.hypot(f[0].x - f[1].x, f[0].y - f[1].y) / gap)));
        x = base.x + mx - first.x; y = base.y + my - first.y; hold(); draw();
      } else if (scale > 1) { x = base.x + e.clientX - first.x; y = base.y + e.clientY - first.y; hold(); draw(); }
      else { const dy = e.clientY - first.y, dx = Math.abs(e.clientX - first.x); if (pull || (dy > 12 && dy > dx * 1.5)) { pull = Math.max(0, dy); draw(); } }
    };
    const up = (e: PointerEvent) => {
      if (!fingers.delete(e.pointerId)) return;
      if (pull > 110) return done.current(index.current);
      if (pull || scale < 1.05) reset();
      const f = [...fingers.values()][0]; if (f) { first = f; base = { x, y, scale }; }
    };
    const wheel = (e: WheelEvent) => { if (!e.ctrlKey) return; e.preventDefault(); scale = Math.max(1, Math.min(5, scale * (1 - e.deltaY / 200))); hold(); draw(); };
    s.addEventListener("pointerdown", down); s.addEventListener("pointermove", move); s.addEventListener("pointerup", up); s.addEventListener("pointercancel", up); s.addEventListener("wheel", wheel, { passive: false });
    return () => { cancelAnimationFrame(frame); if (d.open) d.close(); };
  }, [start]);
  const go = (i: number) => strip.current?.scrollTo({ left: i * strip.current.clientWidth, behavior: calm() ? "auto" : "smooth" });
  return (
    <dialog className="lightbox" ref={box} aria-label="Photos, full screen" onCancel={(e) => { e.preventDefault(); close(at); }} onKeyDown={(e) => { if (e.key === "ArrowRight") go(at + 1); if (e.key === "ArrowLeft") go(at - 1); }}>
      <div className="strip" ref={strip} onScroll={(e) => { const i = Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth); if (i !== at) setAt(i); }}>
        {photos.map((p) => <Photo key={p.src} photo={p} sizes="100vw" first />)}
      </div>
      <button className="round" onClick={() => close(at)} aria-label="Close"><Icon name="close" /></button>
      <p>{photos[at]?.alt}{photos.length > 1 ? ` (${at + 1} of ${photos.length})` : ""}</p>
    </dialog>
  );
}
