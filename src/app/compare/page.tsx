import type { Metadata } from "next";
import Link from "next/link";
import { allDestinations } from "@/lib/catalog";
import { cap, inr } from "@/lib/format";
import { MONTHS } from "@/lib/schemas";

export const metadata: Metadata = { title: "Compare destinations" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  const all = await allDestinations();
  const want = ["a", "b", "c"].map((k) => all.find((d) => d.slug === q[k]));
  const got = want.filter((d) => !!d);
  const rows: [string, (d: (typeof all)[number]) => string][] = [
    ["Where", (d) => d.place], ["Kind of place", (d) => d.themes.map(cap).join(", ")], ["Better months", (d) => d.best_months.map((m) => MONTHS[m - 1].slice(0, 3)).join(", ")],
    ["Good length", (d) => `${d.ideal_days} days`], ["Cost a day, per person", (d) => `about ${inr(d.budget_low)} to ${inr(d.budget_high)}`], ["That whole trip, per person", (d) => `from about ${inr(d.budget_low * d.ideal_days)}`],
    ["Altitude", (d) => `about ${d.elevation_m.toLocaleString("en-IN")} m`], ["Getting there", (d) => d.getting_there], ["Before you go", (d) => d.note ?? "Nothing special"],
  ];
  return (
    <div className="wrap section steps">
      <h1>Compare destinations</h1>
      <form action="/compare" className="actions">
        {(["a", "b", "c"] as const).map((k, i) => <select key={k} name={k} aria-label={`Place ${i + 1}`} defaultValue={want[i]?.slug ?? ""} style={{ width: "auto", flex: "1 1 180px" }}><option value="">{i === 2 ? "Third place (optional)" : "Choose a place"}</option>{all.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}</select>)}
        <button className="button">Compare</button>
      </form>
      {got.length > 0 && <div className="scroll" tabIndex={0} role="region" aria-label="Comparison"><table style={{ minWidth: 200 + got.length * 200 }}><thead><tr><td />{got.map((d) => <th key={d.slug} scope="col" style={{ fontSize: 19 }}><Link href={`/destinations/${d.slug}`}>{d.name}</Link></th>)}</tr></thead>
        <tbody>{rows.map(([label, f]) => <tr key={label}><th scope="row">{label}</th>{got.map((d) => <td key={d.slug}>{f(d)}</td>)}</tr>)}</tbody></table></div>}
    </div>
  );
}
