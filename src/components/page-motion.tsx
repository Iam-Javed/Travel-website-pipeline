"use client";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, ViewTransition, type ReactNode } from "react";

const TABS = ["/", "/destinations", "/packages", "/trips", "/account", "/login"];
const spot = (p: string) => ({ tab: TABS.findIndex((t) => p === t || (t !== "/" && p.startsWith(t + "/"))), depth: p.split("/").filter(Boolean).length });
/** Deeper pages and tabs to the right come from the right; going back comes from the left. The header and menu stay still. */
export function PageMotion({ children }: { children: ReactNode }) {
  const path = usePathname(), last = useRef(path), popped = useRef(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const pop = () => { popped.current = true; };
    addEventListener("popstate", pop);
    return () => removeEventListener("popstate", pop);
  }, []);
  // Runs after the new page is in place and before its movement starts.
  useLayoutEffect(() => {
    if (last.current === path) return;
    const a = spot(last.current), b = spot(path);
    last.current = path;
    const back = a.tab !== b.tab && a.tab >= 0 && b.tab >= 0 ? b.tab < a.tab : b.depth < a.depth;
    document.documentElement.dataset.dir = back ? "back" : "on";
    // The browser's own Back skips page transitions, so the page eases in by itself. iPhones already slide it under the finger.
    if (popped.current && !/iPhone|iPad/.test(navigator.userAgent) && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      box.current?.animate([{ opacity: 0.2, transform: "translateX(-24px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.32,.72,0,1)" });
    popped.current = false;
  }, [path]);
  return <ViewTransition key={path} enter="page" exit="page" default="none"><div ref={box}>{children}</div></ViewTransition>;
}
