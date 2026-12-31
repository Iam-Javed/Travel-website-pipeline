"use client";
import { useRef, useState, ViewTransition } from "react";
import type { Shot } from "@/lib/photos";
import { Photo } from "./photo";

/** Swiping is the phone's own scrolling, snapped to each photo, so it always follows the finger. */
export function Gallery({ slug, photos }: { slug: string; photos: Shot[] }) {
  const strip = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const go = (i: number) => strip.current?.scrollTo({ left: i * strip.current.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return (
    <ViewTransition name={`place-${slug}`} share="photo-move" default="none">
      <div className="gallery">
        <div className="strip" ref={strip} tabIndex={photos.length > 1 ? 0 : undefined} role={photos.length > 1 ? "region" : undefined} aria-label={photos.length > 1 ? "Photos" : undefined}
          onScroll={(e) => { const i = Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth); if (i !== at) setAt(i); }}>
          {photos.map((p, i) => <Photo key={p.src} photo={p} sizes="100vw" first={i === 0} />)}
        </div>
        {photos.length > 1 && (
          <div className="hero-controls dark">
            <button onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
            <span className="ticks-row" aria-hidden="true">{photos.map((p, i) => <i key={p.src} className={i === at ? "on" : ""} />)}</span>
            <button onClick={() => go(at + 1)} disabled={at === photos.length - 1} aria-label="Next photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
          </div>
        )}
      </div>
    </ViewTransition>
  );
}
