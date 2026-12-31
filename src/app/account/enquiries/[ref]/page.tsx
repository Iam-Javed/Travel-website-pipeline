import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ActionButton } from "@/components/small-actions";
import { currentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { cap, inr, requestText } from "@/lib/format";
import type { RequestDetails } from "@/lib/schemas";

export const metadata: Metadata = { title: "Your enquiry" };
type Row = { ref: string; what: string | null; kind: string; asked: RequestDetails; travellers: number; travel_month: string | null; message: string; status: string; total: number | null; details: string; until: string; quote: string; expired: boolean };
export default async function Page({ params }: { params: Promise<{ ref: string }> }) {
  const u = await currentUser();
  if (!u) redirect("/login");
  if (u.mfa_on && !u.mfa) redirect("/security");
  const [e] = await query<Row>(
    `SELECT e.ref, COALESCE(p.title, d.name) AS what, e.kind, e.details AS asked, e.travellers, e.travel_month, e.message, e.status, q.total_inr AS total, q.details,
       to_char(q.valid_until, 'DD Mon YYYY') AS until, q.status AS quote, q.valid_until < (now() AT TIME ZONE 'Asia/Kolkata')::date AS expired
     FROM enquiries e LEFT JOIN packages p ON p.id = e.package_id LEFT JOIN destinations d ON d.slug = e.destination_slug LEFT JOIN quotes q ON q.enquiry_id = e.id
     WHERE e.ref = $1 AND e.user_id = $2`, [(await params).ref, u.id]);
  if (!e) notFound();
  const answer = (a: string) => ({ url: `/api/v1/enquiries/${e.ref}/quote`, method: "PUT", data: { answer: a }, busy: "Sending" });
  return (
    <div className="wrap section"><div className="stack" style={{ maxWidth: 680 }}>
      <p><Link href="/account">Your account</Link></p>
      <h1>{requestText(e.kind, e.asked) ?? e.what ?? "Your enquiry"}</h1>
      <p className="muted">{e.ref}. {e.travellers} travelling{e.travel_month ? `, ${e.travel_month}` : ""}. Status: {cap(e.status)}.</p>
      {e.message && <p className="pre">{e.message}</p>}
      {e.total === null ? <p className="notice">Your quote will appear here when it&apos;s ready.</p> : (
        <section className="quote stack"><h2>Your quote</h2><p className="sum">{inr(e.total)}</p><p className="pre">{e.details}</p>
          {e.quote === "accepted" ? <p className="notice good">You accepted this quote. We&apos;ll contact you to arrange payment and booking. Nothing is booked until we confirm it.</p>
            : e.quote === "declined" ? <p className="notice">You declined this quote.</p>
            : e.expired ? <p className="notice">This quote expired on {e.until}. Send a new enquiry for a fresh one.</p>
            : <><p>Valid until {e.until}. Accepting tells us to go ahead; it doesn&apos;t charge you or book anything by itself.</p>
              <div className="actions"><ActionButton {...answer("accepted")} ask={`Accept this quote for ${inr(e.total)}?`}>Accept quote</ActionButton><ActionButton {...answer("declined")} ask="Decline this quote?" plain>Decline</ActionButton></div></>}
        </section>)}
    </div></div>
  );
}
