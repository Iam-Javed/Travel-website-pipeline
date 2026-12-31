import { staffOnly } from "@/lib/admin";
import { query } from "@/lib/db";
import { connected } from "@/lib/jaskai";

type V = { metric: string; device: string; n: number; p75: number };
const GOOD: Record<string, [number, string]> = { LCP: [2500, "Main content shown"], INP: [200, "Response to a tap"], CLS: [0.1, "Layout movement"], FCP: [1800, "First content"], TTFB: [800, "Server reply"], FPS: [0, "Frames a second while a page moves"], LATE: [5, "Late frames while a page moves"] };
const show = (m: string, v: number) => (m === "FPS" ? `${Math.round(v)}` : m === "LATE" ? `${v.toFixed(1)}%` : m === "CLS" ? v.toFixed(3) : v >= 1000 ? `${(v / 1000).toFixed(1)} s` : `${Math.round(v)} ms`);
export default async function Page() {
  await staffOnly("health");
  const t = Date.now();
  await query("SELECT 1");
  const ms = Date.now() - t;
  const [size] = await query<{ mb: number }>("SELECT round(pg_database_size(current_database()) / 1048576.0)::int AS mb");
  const rows = await query<V>(
    `SELECT metric, device, count(*)::int AS n, percentile_cont(CASE WHEN metric = 'FPS' THEN 0.25 ELSE 0.75 END) WITHIN GROUP (ORDER BY value) AS p75
     FROM web_vitals WHERE created_at > now() - interval '28 days' GROUP BY 1, 2 ORDER BY device, metric`);
  return (
    <div className="stack">
      <h2>System</h2>
      <table style={{ maxWidth: 560 }}><tbody>
        <tr><td>Database</td><td>Answering in {ms} ms, {size.mb} MB used</td></tr>
        <tr><td>JaskAi connection</td><td>{connected() ? "Token is set" : "No token, so only site search works"}</td></tr>
        <tr><td>Version</td><td>{process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local"}</td></tr>
      </tbody></table>
      <h2>Speed on real visitors&apos; devices, last 28 days</h2>
      {rows.length ? <div className="scroll"><table><thead><tr><th>Device</th><th>Measure</th><th>3 in 4 visits are within</th><th>Goal</th><th>Visits</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.metric + r.device}><td>{r.device}</td><td>{GOOD[r.metric][1]} ({r.metric})</td><td>{show(r.metric, r.p75)}{r.metric === "FPS" || r.p75 <= GOOD[r.metric][0] ? "" : ", over the goal"}</td><td>{r.metric === "FPS" ? "The screen's own rate: 60, 90 or 120" : show(r.metric, GOOD[r.metric][0])}</td><td>{r.n}</td></tr>)}</tbody></table></div>
        : <p>No measurements yet. They arrive as people use the site.</p>}
    </div>
  );
}
