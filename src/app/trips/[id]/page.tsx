import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { TripEditor } from "@/components/trip-editor";
import { currentUser } from "@/lib/auth";
import { getDestination } from "@/lib/catalog";
import { query } from "@/lib/db";
import { connected, getConfig } from "@/lib/jaskai";
import { TRIP, type Trip } from "@/lib/trips";

export const metadata: Metadata = { title: "Trip plan" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!u) redirect("/login");
  if (u.mfa_on && !u.mfa) redirect("/security");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [t] = await query<Trip>(`${TRIP} WHERE id = $1 AND user_id = $2`, [id, u.id]);
  if (!t) notFound();
  const [d, cfg] = await Promise.all([t.destination_slug ? getDestination(t.destination_slug) : null, getConfig()]);
  return (
    <div className="wrap section"><div className="stack" style={{ maxWidth: 760 }}>
      <p className="no-print"><Link href="/trips">All trips</Link></p>
      <h1>Trip plan</h1>
      {d && <p>In <Link href={`/destinations/${d.slug}`}>{d.name}</Link>. When it looks right, <Link href="/enquiry">send an enquiry</Link> for a written quote.</p>}
      <TripEditor trip={t} place={d?.name ?? null} low={d?.budget_low ?? 0} high={d?.budget_high ?? 0} jaskai={cfg.enabled && connected()} />
    </div></div>
  );
}
