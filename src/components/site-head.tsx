"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
/** Lies over the picture on pages that open with one. */
export function SiteHead({ children }: { children: ReactNode }) {
  const p = usePathname();
  const over = p === "/" || /^\/(destinations|packages)\/.+/.test(p) || p === "/flights" || p === "/stays";
  return <header className={`site-head${over ? " over" : ""}`}><div className="wrap">{children}</div></header>;
}
