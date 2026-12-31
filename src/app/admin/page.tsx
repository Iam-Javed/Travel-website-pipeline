import Link from "next/link";
import { LineChart } from "@/components/line-chart";
import { staffOnly } from "@/lib/admin";
import { can, type Permission } from "@/lib/auth";
import { query } from "@/lib/db";
import { cap, inr } from "@/lib/format";

type Day = { day: string; n: number };
/** Every day of the last 30, with zeros, in Indian time. */
const daily = (table: "enquiries" | "jaskai_calls") => query<Day>(
  `SELECT to_char(d, 'DD Mon') AS day, count(t.created_at)::int AS n
   FROM generate_series((now() AT TIME ZONE 'Asia/Kolkata')::date - 29, (now() AT TIME ZONE 'Asia/Kolkata')::date, interval '1 day') d
   LEFT JOIN ${table} t ON (t.created_at AT TIME ZONE 'Asia/Kolkata')::date = d::date GROUP BY d ORDER BY d`);
const Bars = ({ rows, empty }: { rows: { label: string; n: number }[]; empty: string }) => {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return rows.some((r) => r.n) ? <ul className="bars">{rows.map((r) => <li key={r.label}><span>{r.label}</span><span className="bar"><i style={{ transform: `scaleX(${r.n / max})` }} /></span><b>{r.n}</b></li>)}</ul> : <p className="muted">{empty}</p>;
};
export default async function Page() {
  const u = await staffOnly();
  const see = (p: Permission) => can(u, p);
  const [[n], enq, ask, status, places, recent] = await Promise.all([
    query<Record<"fresh" | "month" | "before" | "customers" | "joined" | "packs" | "drafts" | "asked" | "failed", number> & { accepted: string | null; won: number }>(
      `SELECT (SELECT count(*)::int FROM enquiries WHERE status = 'new') AS fresh, (SELECT count(*)::int FROM enquiries WHERE created_at > now() - interval '30 days') AS month,
        (SELECT count(*)::int FROM enquiries WHERE created_at BETWEEN now() - interval '60 days' AND now() - interval '30 days') AS before,
        (SELECT count(*)::int FROM users WHERE role = 'customer') AS customers, (SELECT count(*)::int FROM users WHERE role = 'customer' AND created_at > now() - interval '30 days') AS joined,
        (SELECT count(*)::int FROM packages WHERE status = 'published') AS packs, (SELECT count(*)::int FROM packages WHERE status = 'draft') AS drafts,
        (SELECT count(*)::int FROM jaskai_calls WHERE created_at > now() - interval '30 days') AS asked, (SELECT count(*)::int FROM jaskai_calls WHERE outcome = 'failed' AND created_at > now() - interval '30 days') AS failed,
        (SELECT sum(total_inr)::text FROM quotes WHERE status = 'accepted') AS accepted, (SELECT count(*)::int FROM quotes WHERE status = 'accepted') AS won`),
    daily("enquiries"), daily("jaskai_calls"),
    query<{ label: string; n: number }>("SELECT s AS label, (SELECT count(*)::int FROM enquiries WHERE status = s) AS n FROM unnest(ARRAY['new','contacted','quoted','closed']) WITH ORDINALITY x(s, i) ORDER BY i"),
    query<{ label: string; n: number }>("SELECT d.name AS label, count(*)::int AS n FROM enquiries e JOIN destinations d ON d.slug = e.destination_slug GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 6"),
    query<{ id: string; ref: string; name: string; status: string; at: string }>("SELECT id, ref, name, status, to_char(created_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon, HH24:MI') AS at FROM enquiries ORDER BY created_at DESC LIMIT 5"),
  ]);
  const tiles: [boolean, string, string, string][] = [
    [see("enquiries"), "Waiting for a reply", String(n.fresh), n.fresh ? "Answer these first" : "All answered"],
    [see("enquiries"), "Enquiries, 30 days", String(n.month), `${n.before} in the 30 days before`],
    [see("enquiries"), "Accepted quotes", inr(Number(n.accepted ?? 0)), `${n.won} accepted. Not payments received`],
    [see("customers"), "Customers", n.customers.toLocaleString("en-IN"), `${n.joined} joined in 30 days`],
    [see("jaskai"), "Questions to JaskAi, 30 days", String(n.asked), `${n.failed} failed`],
    [see("packages"), "Packages on sale", String(n.packs), `${n.drafts} in draft`],
  ];
  return (
    <div className="steps">
      <p className="muted">{u.role === "super_admin" ? "You own this platform." : "You are an administrator."}</p>
      <div className="kpis">{tiles.filter(([ok]) => ok).map(([, label, v, sub]) => <div className="kpi" key={label}><p>{label}</p><strong>{v}</strong><p className="small muted">{sub}</p></div>)}</div>
      <div className="dash">
        {see("enquiries") && <section className="tile wide-tile"><h2>Enquiries a day</h2><LineChart points={enq} unit="Enquiries" /></section>}
        {see("enquiries") && <section className="tile"><h2>Where they stand</h2><Bars rows={status.map((r) => ({ ...r, label: cap(r.label) }))} empty="No enquiries yet." /></section>}
        {see("jaskai") && <section className="tile wide-tile"><h2>Questions to JaskAi a day</h2><LineChart points={ask} unit="Questions" /></section>}
        {see("enquiries") && <section className="tile"><h2>Most asked places</h2><Bars rows={places} empty="Nobody has asked about a place yet." /></section>}
        {see("enquiries") && <section className="tile full-tile"><div className="head"><h2>Latest enquiries</h2><Link href="/admin/enquiries">All</Link></div>
          {recent.length ? <div className="scroll"><table><thead><tr><th>Received</th><th>From</th><th>Reference</th><th>Status</th></tr></thead><tbody>{recent.map((r) => <tr key={r.id}><td>{r.at}</td><td>{r.name}</td><td><Link href={`/admin/enquiries/${r.id}`}>{r.ref}</Link></td><td>{cap(r.status)}</td></tr>)}</tbody></table></div> : <p className="muted">They appear here as soon as someone sends one.</p>}</section>}
      </div>
    </div>
  );
}
