import Link from "next/link";
import { StatusSelect } from "@/components/status-select";
import { staffOnly } from "@/lib/admin";
import { query } from "@/lib/db";
import { requestText } from "@/lib/format";
import type { RequestDetails } from "@/lib/schemas";

type Row = { id: string; ref: string; what: string | null; kind: string; asked: RequestDetails; name: string; email: string; phone: string; travellers: number; travel_month: string | null; message: string; status: string; quote: string | null; created: string };
export default async function Page() {
  await staffOnly("enquiries");
  const rows = await query<Row>(
    `SELECT e.id, e.ref, COALESCE(p.title, d.name) AS what, e.kind, e.details AS asked, e.name, e.email, e.phone, e.travellers, e.travel_month, e.message, e.status, q.status AS quote,
       to_char(e.created_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon, HH24:MI') AS created
     FROM enquiries e LEFT JOIN packages p ON p.id = e.package_id LEFT JOIN destinations d ON d.slug = e.destination_slug LEFT JOIN quotes q ON q.enquiry_id = e.id
     ORDER BY (e.status = 'closed'), e.created_at DESC LIMIT 200`);
  if (!rows.length) return <p>No enquiries yet. They appear here the moment someone sends one.</p>;
  return (
    <div className="scroll"><table>
      <thead><tr><th>Received</th><th>Trip</th><th>Customer</th><th>Message</th><th>Status</th></tr></thead>
      <tbody>{rows.map((r) => (
        <tr key={r.id}>
          <td>{r.created}<br /><span className="small muted">{r.ref}</span><br /><Link href={`/admin/enquiries/${r.id}`}>{r.quote ? `Quote ${r.quote}` : "Write a quote"}</Link></td>
          <td>{requestText(r.kind, r.asked) ?? r.what ?? "Not decided"}<br /><span className="small muted">{r.travellers} travelling{r.travel_month ? `, ${r.travel_month}` : ""}</span></td>
          <td>{r.name}<br /><a href={`mailto:${r.email}`}>{r.email}</a><br /><a href={`tel:${r.phone.replace(/[^+\d]/g, "")}`}>{r.phone}</a></td>
          <td style={{ minWidth: 220, whiteSpace: "pre-wrap" }}>{r.message}</td>
          <td><StatusSelect id={r.id} status={r.status} label={`Status of ${r.ref}`} /></td>
        </tr>))}</tbody>
    </table></div>
  );
}
