import { staffOnly } from "@/lib/admin";
import { query } from "@/lib/db";

type Row = { id: string; action: string; target: string; detail: object; who: string | null; at: string };
export default async function Page() {
  await staffOnly("activity");
  const rows = await query<Row>(
    `SELECT a.id::text, a.action, a.target, a.detail, u.email AS who, to_char(a.created_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon YYYY, HH24:MI') AS at
     FROM audit_log a LEFT JOIN users u ON u.id = a.actor_id ORDER BY a.id DESC LIMIT 200`);
  if (!rows.length) return <p>No changes recorded yet.</p>;
  return (
    <div className="scroll"><table><thead><tr><th>When</th><th>Who</th><th>Action</th><th>On</th><th>Detail</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.id}><td>{r.at}</td><td>{r.who ?? "Server command"}</td><td>{r.action}</td><td>{r.target}</td><td>{Object.entries(r.detail).map(([k, v]) => `${k}: ${v}`).join(", ")}</td></tr>)}</tbody></table></div>
  );
}
