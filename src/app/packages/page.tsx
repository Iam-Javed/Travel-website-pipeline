import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { PackCard } from "@/components/pack-card";
import { searchPackages } from "@/lib/catalog";
import { cap, plural } from "@/lib/format";
import { CATEGORIES, packageSearch } from "@/lib/schemas";

export const metadata: Metadata = { title: "Packages" };
type Query = Promise<Record<string, string | string[] | undefined>>;
export default async function Page({ searchParams }: { searchParams: Query }) {
  const s = packageSearch.parse(await searchParams);
  const [packs, all] = await Promise.all([searchPackages(s), searchPackages({ sort: "price" })]);
  // Only offer kinds that exist, so a choice never leads nowhere by itself.
  const kinds = CATEGORIES.filter((c) => all.some((p) => p.category === c));
  return (
    <div className="wrap section steps">
      <div className="head" style={{ margin: 0 }}><h1>Packages</h1><p className="muted" role="status">{plural(packs.length, "package")}. Prices are starting prices; your written quote has the final figure.</p></div>
      <Form action="/packages" className="pack-filters" key={JSON.stringify(s)}>
        <div><label htmlFor="category">Kind</label><select id="category" name="category" defaultValue={s.category ?? ""}><option value="">Any</option>{kinds.map((c) => <option key={c} value={c}>{cap(c)}</option>)}</select></div>
        <div><label htmlFor="max">Price up to (₹)</label><input id="max" name="max" type="number" min={1} step="any" defaultValue={s.max} /></div>
        <div><label htmlFor="days">Up to days</label><input id="days" name="days" type="number" min={1} max={60} defaultValue={s.days} /></div>
        <div><label htmlFor="sort">Sort by</label><select id="sort" name="sort" defaultValue={s.sort}><option value="price">Lowest price first</option><option value="price-desc">Highest price first</option><option value="days">Shortest first</option></select></div>
        <button className="button">Show packages</button>
      </Form>
      {packs.length ? <div className="packs flat">{packs.map((p) => <PackCard key={p.id} p={p} as="h2" />)}</div>
        : <div className="notice stack"><p>{all.length ? "No package matches all of that." : "No packages are on sale right now."}</p>{all.length > 0 && <Link className="button plain" href="/packages">Show all packages</Link>}</div>}
    </div>
  );
}
