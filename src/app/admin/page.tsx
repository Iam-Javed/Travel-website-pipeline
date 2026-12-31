import { staffOnly } from "@/lib/admin";
import { can } from "@/lib/auth";
import { query } from "@/lib/db";

export default async function Page() {
  const u = await staffOnly();
  const [n] = await query<Record<"fresh" | "week" | "customers" | "packs" | "drafts" | "asked", number>>(
    `SELECT (SELECT count(*)::int FROM enquiries WHERE status = 'new') AS fresh,
      (SELECT count(*)::int FROM enquiries WHERE created_at > now() - interval '7 days') AS week,
      (SELECT count(*)::int FROM users WHERE role = 'customer') AS customers,
      (SELECT count(*)::int FROM packages WHERE status = 'published') AS packs,
      (SELECT count(*)::int FROM packages WHERE status = 'draft') AS drafts,
      (SELECT count(*)::int FROM jaskai_calls WHERE created_at > now() - interval '7 days') AS asked`);
  const rows: [boolean, string, number][] = [
    [can(u, "enquiries"), "Enquiries waiting for a reply", n.fresh], [can(u, "enquiries"), "Enquiries in the last 7 days", n.week],
    [can(u, "customers"), "Customer accounts", n.customers], [can(u, "packages"), "Packages on sale", n.packs],
    [can(u, "packages"), "Package drafts", n.drafts], [can(u, "jaskai"), "Questions to JaskAi in the last 7 days", n.asked],
  ];
  return (
    <div className="stack">
      <p>{u.role === "super_admin" ? "You own this platform." : "You are an administrator."}</p>
      <table style={{ maxWidth: 520 }}><tbody>{rows.filter(([ok]) => ok).map(([, label, v]) => <tr key={label}><th scope="row" style={{ borderBottom: "1px solid var(--line)", fontSize: 16, fontWeight: 500 }}>{label}</th><td><strong>{v.toLocaleString("en-IN")}</strong></td></tr>)}</tbody></table>
    </div>
  );
}
