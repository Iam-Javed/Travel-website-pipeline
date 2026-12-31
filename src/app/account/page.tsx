import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionButton } from "@/components/small-actions";
import { currentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { cap, plural, searchLink, requestText } from "@/lib/format";
import type { RequestDetails } from "@/lib/schemas";

export const metadata: Metadata = { title: "Your account" };
type Row = { ref: string; what: string | null; kind: string; asked: RequestDetails; travellers: number; status: string; quote: string | null; created: string };
export default async function Page() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.mfa_on && !user.mfa) redirect("/security");
  const [saved, enquiries] = await Promise.all([
    query<{ slug: string; name: string; place: string }>(
      "SELECT d.slug, d.name, d.place FROM saved_destinations s JOIN destinations d ON d.slug = s.destination_slug WHERE s.user_id = $1 ORDER BY s.created_at DESC", [user.id]),
    query<Row>(
      `SELECT e.ref, COALESCE(p.title, d.name) AS what, e.kind, e.details AS asked, e.travellers, e.status, q.status AS quote, to_char(e.created_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon YYYY') AS created
       FROM enquiries e LEFT JOIN packages p ON p.id = e.package_id LEFT JOIN destinations d ON d.slug = e.destination_slug LEFT JOIN quotes q ON q.enquiry_id = e.id
       WHERE e.user_id = $1 ORDER BY e.created_at DESC LIMIT 100`, [user.id]),
  ]);
  const searches = await query<{ id: string; label: string; filters: object }>("SELECT id, label, filters FROM saved_searches WHERE user_id = $1 ORDER BY created_at DESC", [user.id]);
  return (
    <div className="wrap section" style={{ display: "grid", gap: "var(--s6)" }}>
      <div><h1>{user.name}</h1><p className="muted">{user.email}</p><p className="actions" style={{ marginTop: 10 }}><Link className="button" href="/trips">Your trips</Link><Link className="button plain" href="/account/settings">Settings</Link></p></div>
      <section className="stack"><h2>Your enquiries</h2>
        {enquiries.length ? <div className="scroll"><table>
          <thead><tr><th>Reference</th><th>Trip</th><th>Travellers</th><th>Sent</th><th>Status</th></tr></thead>
          <tbody>{enquiries.map((e) => <tr key={e.ref}><td><Link href={`/account/enquiries/${e.ref}`}>{e.ref}</Link></td><td>{requestText(e.kind, e.asked) ?? e.what ?? "Not decided"}</td><td>{e.travellers}</td><td>{e.created}</td><td>{e.quote === "sent" ? "Quote ready" : e.quote ? `Quote ${e.quote}` : cap(e.status)}</td></tr>)}</tbody>
        </table></div> : <p>Enquiries you send while signed in show up here. <Link href="/enquiry">Send one</Link></p>}
      </section>
      <section className="stack"><h2>Saved places</h2>
        {saved.length ? <><p className="muted">{plural(saved.length, "place")}</p><ul className="stack">{saved.map((d) => <li key={d.slug}><Link href={`/destinations/${d.slug}`}>{d.name}</Link>, {d.place}</li>)}</ul></>
          : <p>Open any place and choose Save this place. <Link href="/destinations">Browse destinations</Link></p>}
      </section>
      {searches.length > 0 && <section className="stack"><h2>Saved searches</h2>
        {searches.map((x) => <div className="actions" key={x.id}><Link href={searchLink(x.filters)} style={{ marginRight: "auto" }}>{x.label}</Link><ActionButton url={`/api/v1/me/searches/${x.id}`} method="DELETE" busy="Removing" plain>Remove</ActionButton></div>)}
      </section>}
    </div>
  );
}
