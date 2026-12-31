"use client";
import { FastLink as Link } from "@/components/fast-link";
import { useCallback, useEffect, useRef, useState, ViewTransition } from "react";
import type { Destination } from "@/lib/catalog";
import type { Shot } from "@/lib/photos";
import { Board } from "./board";
import { Photo } from "./photo";

type Slide = { place: Pick<Destination, "slug" | "name" | "place" | "hindi" | "local_name" | "local_lang" | "elevation_m">; photo: Shot };
const HOLD = 6500;
/** Moves by itself, stops for a finger, the pause button, a hidden tab, or anyone who prefers less motion. */
export function HeroSlides({ slides }: { slides: Slide[] }) {
  const [at, setAt] = useState(0);
  const [mounted, setMounted] = useState(1); // photos are fetched one ahead, not all at once
  const [playing, setPlaying] = useState(false);
  const ready = useRef(new Set<number>());
  const from = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const n = slides.length;
  const go = useCallback((i: number) => { setAt((i + n) % n); setMounted((m) => Math.max(m, Math.min(n, ((i + n) % n) + 2))); }, [n]);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => { setMounted((m) => Math.max(m, 2)); setPlaying(true); }, 1500);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!playing || n < 2) return;
    const t = setInterval(() => { if (!document.hidden && !from.current && ready.current.has((at + 1) % n)) go(at + 1); }, HOLD);
    return () => clearInterval(t);
  }, [playing, at, n, go]);

  const s = slides[at];
  return (
    <section className="hero" aria-roledescription="carousel" aria-label="Places to go"
      onPointerDown={(e) => { from.current = { x: e.clientX, y: e.clientY }; swiped.current = false; }}
      onPointerUp={(e) => {
        const f = from.current; from.current = null;
        if (!f) return;
        const dx = e.clientX - f.x;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - f.y)) { swiped.current = true; setPlaying(false); go(at + (dx < 0 ? 1 : -1)); }
      }}
      onPointerCancel={() => { from.current = null; }}
      onClickCapture={(e) => { if (swiped.current) { e.preventDefault(); e.stopPropagation(); swiped.current = false; } }}>
      <div className="hero-photo">
        {slides.slice(0, mounted).map((x, i) => {
          const pic = <Photo photo={x.photo} sizes="100vw" first={i === 0} decorative={i !== at} onReady={() => ready.current.add(i)} />;
          return <div key={x.place.slug} className={`slide${i === at ? " on" : ""}`} aria-hidden={i !== at}>{i === at ? <ViewTransition name={`place-${x.place.slug}`} share="photo-move" default="none">{pic}</ViewTransition> : pic}</div>;
        })}
      </div>
      <div className="post">
        <Link href={`/destinations/${s.place.slug}`} className="post-link" aria-label={`${s.place.name}, ${s.place.place}`} key={s.place.slug}><Board place={s.place} /></Link>
        <div className="legs" aria-hidden="true"><i /><i /></div>
      </div>
      {n > 1 && (
        <div className="hero-controls dark">
          <button onClick={() => { setPlaying(false); go(at - 1); }} aria-label="Previous photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
          <span className="ticks-row" aria-hidden="true">{slides.map((x, i) => <i key={x.place.slug} className={i === at ? "on" : ""} />)}</span>
          <button onClick={() => { setPlaying(false); go(at + 1); }} aria-label="Next photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
          <button onClick={() => { setPlaying(!playing); setMounted((m) => Math.max(m, Math.min(n, at + 2))); }} aria-label={playing ? "Pause slideshow" : "Play slideshow"}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={playing ? "M9 6v12M15 6v12" : "M8 5l11 7-11 7z"} /></svg></button>
        </div>
      )}
    </section>
  );
}
