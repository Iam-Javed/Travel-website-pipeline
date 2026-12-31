"use client";
import { useCallback, useEffect, useRef, useState, ViewTransition } from "react";
import type { Shot } from "@/lib/photos";
import { FastLink } from "./fast-link";
import { Icon } from "./icon";
import { Photo } from "./photo";

type Slide = { slug: string; name: string; place: string; native: string; lang: string; photo: Shot };
const HOLD = 6500;
/** Moves by itself, and stops for a finger, the pause button, a hidden tab, or anyone who prefers less motion. */
export function HeroSlides({ slides }: { slides: Slide[] }) {
  const [at, setAt] = useState(0);
  const [mounted, setMounted] = useState(1); // photos are fetched one ahead, not all at once
  const [playing, setPlaying] = useState(false);
  const ready = useRef(new Set<number>());
  const from = useRef<{ x: number; y: number } | null>(null);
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
      onPointerDown={(e) => { from.current = { x: e.clientX, y: e.clientY }; }}
      onPointerUp={(e) => {
        const f = from.current; from.current = null;
        const dx = f ? e.clientX - f.x : 0;
        if (f && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - f.y)) { setPlaying(false); go(at + (dx < 0 ? 1 : -1)); }
      }}
      onPointerCancel={() => { from.current = null; }}>
      <div className="hero-photo">
        {slides.slice(0, mounted).map((x, i) => {
          const pic = <Photo photo={x.photo} sizes="100vw" first={i === 0} decorative={i !== at} onReady={() => ready.current.add(i)} />;
          return <div key={x.slug} className={`slide${i === at ? " on" : ""}`} aria-hidden={i !== at}>{i === at ? <ViewTransition name={`place-${x.slug}`} share="photo-move" default="none">{pic}</ViewTransition> : pic}</div>;
        })}
      </div>
      <div className="hero-shade" aria-hidden="true" />
      <div className="wrap hero-text">
        <FastLink href={`/destinations/${s.slug}`} className="hero-name" key={s.slug} draggable={false}>
          <span className="native" lang={s.lang}>{s.native}</span><span className="huge">{s.name}</span><span className="hero-place">{s.place}<Icon name="right" size={18} /></span>
        </FastLink>
      </div>
      {n > 1 && (
        <div className="wrap hero-bar"><div className="controls">
          <button onClick={() => { setPlaying(false); go(at - 1); }} aria-label="Previous photo"><Icon name="left" /></button>
          <span className="ticks-row" aria-hidden="true">{slides.map((x, i) => <i key={x.slug} className={i === at ? "on" : ""} />)}</span>
          <button onClick={() => { setPlaying(false); go(at + 1); }} aria-label="Next photo"><Icon name="right" /></button>
          <button onClick={() => { setPlaying(!playing); setMounted((m) => Math.max(m, Math.min(n, at + 2))); }} aria-label={playing ? "Pause slideshow" : "Play slideshow"}><Icon name={playing ? "pause" : "play"} /></button>
        </div></div>
      )}
    </section>
  );
}
