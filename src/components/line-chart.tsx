"use client";
import { useRef, useState } from "react";
type P = { points: { day: string; n: number }[]; unit: string };
const W = 640, H = 210, L = 30, B = 24, T = 14;
/** One series, one axis. Point, or use the arrow keys, to read a day. */
export function LineChart({ points, unit }: P) {
  const [at, setAt] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const top = Math.max(4, Math.ceil(Math.max(...points.map((p) => p.n)) / 4) * 4), n = points.length;
  const x = (i: number) => L + (i * (W - L - 12)) / (n - 1), y = (v: number) => T + (H - T - B) * (1 - v / top);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.n).toFixed(1)}`).join("");
  const move = (e: React.PointerEvent) => { const r = svg.current!.getBoundingClientRect(); setAt(Math.max(0, Math.min(n - 1, Math.round((((e.clientX - r.left) / r.width) * W - L) / ((W - L - 12) / (n - 1)))))); };
  const p = at === null ? null : points[at];
  return (
    <div className="chart">
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="img" tabIndex={0} aria-label={`${unit} a day over ${n} days. Highest ${Math.max(...points.map((q) => q.n))}.`} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
        onKeyDown={(e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); setAt((o) => Math.max(0, Math.min(n - 1, (o ?? n - 1) + d))); } }}>
        {[0, top / 2, top].map((v) => <g key={v}><line x1={L} x2={W - 12} y1={y(v)} y2={y(v)} className="grid" /><text x={L - 8} y={y(v) + 4} textAnchor="end">{v}</text></g>)}
        {[0, Math.floor((n - 1) / 2), n - 1].map((i) => <text key={i} x={x(i)} y={H - 4} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}>{points[i].day}</text>)}
        <path d={`${line}L${x(n - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} className="area" /><path d={line} className="line" pathLength={1} />
        {at !== null && p && <><line x1={x(at)} x2={x(at)} y1={T} y2={y(0)} className="cross" /><circle cx={x(at)} cy={y(p.n)} r="5.500" className="dot" /></>}
      </svg>
      <p className="chart-tip" role="status">{p ? <><strong>{p.n}</strong> on {p.day}</> : <span className="muted">Point at a day to read it</span>}</p>
    </div>
  );
}
