import Link from "next/link";
import { staffOnly } from "@/lib/admin";
import { listPackages } from "@/lib/catalog";
import { cap, inr } from "@/lib/format";

export default async function Page() {
  await staffOnly("packages");
  const packs = await listPackages({ drafts: true });
  return (
    <div className="stack">
      <Link className="button" href="/admin/packages/new">Add a package</Link>
      <div className="scroll"><table>
        <thead><tr><th>Package</th><th>Destination</th><th>Length</th><th>From</th><th>Status</th></tr></thead>
        <tbody>{packs.map((p) => <tr key={p.id}><td><Link href={`/admin/packages/${p.id}`}>{p.title}</Link></td><td>{p.destination}</td><td>{p.days} days, {p.nights} nights</td><td>{inr(p.price_inr)}</td><td>{cap(p.status)}</td></tr>)}</tbody>
      </table></div>
    </div>
  );
}
