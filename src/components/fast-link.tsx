"use client";
import Link from "next/link";
import { useEffect, useState, type ComponentProps } from "react";
/** Fetches the whole next page while its link is on screen, so a tap opens it at once. People saving data get it on touch instead. */
export function FastLink(props: ComponentProps<typeof Link>) {
  const [full, setFull] = useState(false);
  useEffect(() => {
    const net = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (net?.saveData || /2g/.test(net?.effectiveType ?? "")) return;
    const t = setTimeout(() => setFull(true), 600); // after the page itself has settled
    return () => clearTimeout(t);
  }, []);
  const soon = () => setFull(true);
  return <Link {...props} prefetch={full ? true : false} onPointerEnter={soon} onTouchStart={soon} onFocus={soon} />;
}
