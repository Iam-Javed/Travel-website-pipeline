import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { cap, plural } from "@/lib/format";

export const metadata: Metadata = { title: "Your account" };
type Row = { ref: string; what: string | null; travellers: number; status: string; created: string };
export default async function Page() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.mfa_on && !user.mfa) redirect("/security");
  const [saved, enquiries] = await Promise.all([
    query<{ slug: string; name: string; place: string }>(
      "SELECT d.slug, d.name, d.place FROM saved_destinations s JOIN destinations d ON d.slug = s.destination_slug WHERE s.user_id = $1 ORDER BY s.created_at DESC", [user.id]),
    query<Row>(
      `SELECT e.ref, COALESCE(p.title, d.name) AS what, e.travellers, e.status, to_char(e.created_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon YYYY') AS created
       FROM enquiries e LEFT JOIN packages p ON p.id = e.package_id LEFT JOIN destinations d ON d.slug = e.destination_slug
       WHERE e.user_id = $1 ORDER BY e.created_at DESC LIMIT 100`, [user.id]),
  ]);
  return (
    <div className="wrap section" style={{ display: "grid", gap: "var(--s6)" }}>
      <div><h1>{user.name}</h1><p className="muted">{user.email}</p><p><Link href="/security">Two-step sign-in is {user.mfa_on ? "on" : "off"}</Link></p></div>
      <section className="stack"><h2>Your enquiries</h2>
        {enquiries.length ? <div className="scroll"><table>
          <thead><tr><th>Reference</th><th>Trip</th><th>Travellers</th><th>Sent</th><th>Status</th></tr></thead>
          <tbody>{enquiries.map((e) => <tr key={e.ref}><td>{e.ref}</td><td>{e.what ?? "Not decided"}</td><td>{e.travellers}</td><td>{e.created}</td><td>{cap(e.status)}</td></tr>)}</tbody>
        </table></div> : <p>Enquiries you send while signed in show up here. <Link href="/enquiry">Send one</Link></p>}
      </section>
      <section className="stack"><h2>Saved places</h2>
        {saved.length ? <><p className="muted">{plural(saved.length, "place")}</p><ul className="stack">{saved.map((d) => <li key={d.slug}><Link href={`/destinations/${d.slug}`}>{d.name}</Link>, {d.place}</li>)}</ul></>
          : <p>Open any place and choose Save this place. <Link href="/destinations">Browse destinations</Link></p>}
      </section>
    </div>
  );
}
