import Link from "next/link";
import { notFound } from "next/navigation";
import { ApiForm, Field } from "@/components/api-form";
import { staffOnly } from "@/lib/admin";
import { query } from "@/lib/db";
import { cap, inr, requestText } from "@/lib/format";
import type { RequestDetails } from "@/lib/schemas";

type Row = { id: string; ref: string; what: string | null; kind: string; asked: RequestDetails; name: string; email: string; phone: string; travellers: number; travel_month: string | null; message: string; has_account: boolean; total: number | null; details: string | null; until: string | null; quote: string | null };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await staffOnly("enquiries");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [e] = await query<Row>(
    `SELECT e.id, e.ref, COALESCE(p.title, d.name) AS what, e.kind, e.details AS asked, e.name, e.email, e.phone, e.travellers, e.travel_month, e.message, e.user_id IS NOT NULL AS has_account,
       q.total_inr AS total, q.details, to_char(q.valid_until, 'YYYY-MM-DD') AS until, q.status AS quote
     FROM enquiries e LEFT JOIN packages p ON p.id = e.package_id LEFT JOIN destinations d ON d.slug = e.destination_slug LEFT JOIN quotes q ON q.enquiry_id = e.id WHERE e.id = $1`, [id]);
  if (!e) notFound();
  return (
    <div className="stack" style={{ maxWidth: 640 }}>
      <p><Link href="/admin/enquiries">All enquiries</Link></p>
      <h2>{e.ref}: {requestText(e.kind, e.asked) ?? e.what ?? "Not decided"}</h2>
      <p>{e.name}, <a href={`mailto:${e.email}`}>{e.email}</a>, {e.phone}<br />{e.travellers} travelling{e.travel_month ? `, ${e.travel_month}` : ""}</p>
      {e.message && <p className="notice pre">{e.message}</p>}
      <h2>Quote{e.quote ? `: ${e.quote}` : ""}</h2>
      {!e.has_account && <p className="notice">This person enquired without an account, so they can&apos;t see the quote on the site. Send it to them by email or phone as well.</p>}
      {e.quote === "accepted" ? <><p className="sum">{inr(e.total!)}</p><p className="pre">{e.details}</p><p>Accepted, so it can&apos;t be changed.</p></> : (
        <ApiForm action={`/api/v1/admin/enquiries/${e.id}/quote`} method="PUT" submit={e.quote ? "Send new quote" : "Send quote"} busy="Sending" goTo="/admin/enquiries">
          <div className="two"><Field label="Total for everyone (₹)" name="total" type="number" min={1} defaultValue={e.total ?? undefined} /><Field label="Valid until" name="validUntil" type="date" defaultValue={e.until ?? undefined} /></div>
          <Field label="What's included, and what isn't" name="details" area defaultValue={e.details ?? undefined} />
        </ApiForm>)}
      {e.quote && <p className="small muted">{cap(e.quote)}. Sending a new quote replaces this one.</p>}
    </div>
  );
}
