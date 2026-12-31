"use client";
import { usePathname } from "next/navigation";
import { useReportWebVitals } from "next/web-vitals";
import { useEffect, useRef } from "react";

const WANTED = ["LCP", "INP", "CLS", "FCP", "TTFB"];
const pattern = (p: string) => p.replace(/^\/(destinations|packages|trips)\/.+/, "/$1/[slug]").replace(/^\/account\/.+/, "/account").replace(/^\/admin\/.*/, "/admin").replace(/[^a-z/[\]-]/g, "").slice(0, 60) || "/";
type Metric = Parameters<Parameters<typeof useReportWebVitals>[0]>[0];
const report = (m: Metric) => { if (WANTED.includes(m.name)) send(m.name, m.value); };
function send(metric: string, value: number) {
  const device = matchMedia("(pointer: fine)").matches ? "computer" : innerWidth < 700 ? "phone" : "tablet";
  void fetch("/api/v1/vitals", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ metric, value, page: pattern(location.pathname), device }) }).then((r) => r.text()).catch(() => {});
}
/** Reports how fast pages are on real devices. No cookie, no identity. */
export function Vitals() {
  useReportWebVitals(report);
  const path = usePathname(), first = useRef(true);
  // While a page slides in, count the frames this screen really shows. This is how a 90 or 120 Hz phone proves itself.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const at: number[] = [];
    let id = requestAnimationFrame(function f(t) {
      at.push(t);
      if (t - at[0] < 700) { id = requestAnimationFrame(f); return; }
      const gaps = at.slice(1).map((x, i) => x - at[i]), sorted = [...gaps].sort((a, b) => a - b), usual = sorted[sorted.length >> 1];
      if (gaps.length < 15) return;
      send("FPS", (1000 * gaps.length) / (at.at(-1)! - at[0]));
      send("LATE", (100 * gaps.filter((g) => g > usual * 1.5).length) / gaps.length);
    });
    return () => cancelAnimationFrame(id);
  }, [path]);
  return null;
}
