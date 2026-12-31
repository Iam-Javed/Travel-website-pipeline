"use client";
import { useReportWebVitals } from "next/web-vitals";

const WANTED = ["LCP", "INP", "CLS", "FCP", "TTFB"];
const pattern = (p: string) => p.replace(/^\/(destinations|packages)\/.+/, "/$1/[slug]").replace(/^\/admin\/.*/, "/admin").replace(/[^a-z/[\]-]/g, "").slice(0, 60) || "/";
type Metric = Parameters<Parameters<typeof useReportWebVitals>[0]>[0];
const report = (m: Metric) => {
  if (!WANTED.includes(m.name)) return;
  const device = matchMedia("(pointer: fine)").matches ? "computer" : innerWidth < 700 ? "phone" : "tablet";
  void fetch("/api/v1/vitals", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ metric: m.name, value: m.value, page: pattern(location.pathname), device }) }).then((r) => r.text()).catch(() => {});
};
/** Reports how fast pages are on real devices. No cookie, no identity. */
export function Vitals() { useReportWebVitals(report); return null; }
