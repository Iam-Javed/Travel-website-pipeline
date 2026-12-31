import type { Metadata } from "next";
import { FastLink as Link } from "@/components/fast-link";
import { redirect } from "next/navigation";
import { ApiForm, Field } from "@/components/api-form";
import { currentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { plural } from "@/lib/format";

export const metadata: Metadata = { title: "Your trips" };
export default async function Page() {
  const u = await currentUser();
  if (!u) redirect("/login");
  if (u.mfa_on && !u.mfa) redirect("/security");
  const trips = await query<{ id: string; title: string; n: number; travellers: number; start: string | null }>(
    "SELECT id, title, jsonb_array_length(days) AS n, travellers, to_char(start_date, 'DD Mon YYYY') AS start FROM trips WHERE user_id = $1 ORDER BY updated_at DESC", [u.id]);
  return (
    <div className="wrap section steps">
      <h1>Your trips</h1>
      {trips.length > 0 && <ul className="departures">{trips.map((t) => <li key={t.id}><Link href={`/trips/${t.id}`}><strong>{t.title}</strong><span className="why">{t.start ? `Starts ${t.start}` : "No date yet"}</span><span className="len">{plural(t.n, "day")}</span><span className="cost">{t.travellers === 1 ? "1 person" : `${t.travellers} people`}</span></Link></li>)}</ul>}
      <section className="stack" style={{ maxWidth: 620 }}><h2>Plan a new one</h2>
        <ApiForm action="/api/v1/trips" submit="Make a plan" busy="Planning" goTo="/trips">
          <Field label="Describe the trip" name="describe" area hint="For example: Chennai to Kashmir for seven days with my family, budget ₹80,000." />
        </ApiForm>
      </section>
    </div>
  );
}
