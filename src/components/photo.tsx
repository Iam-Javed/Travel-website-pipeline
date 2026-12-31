"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Shot } from "@/lib/photos";

type Props = { photo: Shot; sizes: string; first?: boolean; className?: string; decorative?: boolean; onReady?: () => void };
/** Shows a soft, blurred version at once and fades the sharp photo in over it. A photo already on the device appears directly. */
export function Photo({ photo, sizes, first, className = "", decorative, onReady }: Props) {
  const img = useRef<HTMLImageElement>(null);
  const [waiting, setWaiting] = useState(false);
  // The server sends it visible, so it never depends on scripts.
  useEffect(() => { if (!img.current?.complete) setWaiting(true); else onReady?.(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const done = () => { setWaiting(false); onReady?.(); };
  return (
    <span className={`photo ${className}`} style={photo.blur ? { backgroundImage: `url(${photo.blur})` } : undefined}>
      <Image ref={img} src={photo.src} alt={decorative ? "" : photo.alt} fill sizes={sizes} preload={first} loading={first ? undefined : "lazy"} draggable={false}
        className={waiting && !first ? "waiting" : ""} onLoad={done} onError={done} />
    </span>
  );
}
