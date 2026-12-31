import Link from "next/link";
import { staffOnly } from "@/lib/admin";
import { query } from "@/lib/db";
import { inr } from "@/lib/format";

export default async function Page() {
  await staffOnly("destinations");
  const rows = await query<{ slug: string; name: string; place: string; budget_low: number; budget_high: number }>("SELECT slug, name, place, budget_low, budget_high FROM destinations ORDER BY name");
  return <div className="scroll"><table><thead><tr><th>Destination</th><th>State or country</th><th>Daily cost estimate</th></tr></thead>
    <tbody>{rows.map((d) => <tr key={d.slug}><td><Link href={`/admin/destinations/${d.slug}`}>{d.name}</Link></td><td>{d.place}</td><td>{inr(d.budget_low)} to {inr(d.budget_high)}</td></tr>)}</tbody></table></div>;
}
