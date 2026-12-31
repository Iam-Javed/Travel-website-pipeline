import type { Metadata } from "next";
import Form from "next/form";
import { FastLink as Link } from "@/components/fast-link";
import { searchSights, type Sight } from "@/lib/catalog";
import { cap, plural } from "@/lib/format";
import { sightSearch, THEMES } from "@/lib/schemas";

export const metadata: Metadata = { title: "Attractions" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = sightSearch.parse(await searchParams);
  const sights = await searchSights(s);
  const groups = Map.groupBy<string, Sight>(sights, (x) => x.slug);
  return (
    <div className="wrap section steps">
      <div className="head" style={{ margin: 0 }}><h1>Attractions</h1><p role="status">{plural(sights.length, "attraction")}</p></div>
      <Form action="/attractions" className="pack-filters" key={JSON.stringify(s)}>
        <div><label htmlFor="q">Search</label><input id="q" name="q" type="search" placeholder="Fort, temple, Kerala" defaultValue={s.q} /></div>
        <div><label htmlFor="theme">Kind of place</label><select id="theme" name="theme" defaultValue={s.theme ?? ""}><option value="">Any</option>{THEMES.map((t) => <option key={t} value={t}>{cap(t)}</option>)}</select></div>
        <div><label htmlFor="region">Region</label><select id="region" name="region" defaultValue={s.region ?? ""}><option value="">India and abroad</option><option value="india">India</option><option value="international">Abroad</option></select></div>
        <button className="button">Search</button>
      </Form>
      {groups.size === 0 && <div className="notice stack"><p>Nothing matches that.</p><Link className="button plain" href="/attractions">Show all attractions</Link></div>}
      <div className="sight-groups">
        {[...groups].map(([slug, list]) => (
          <section key={slug}><h2><Link href={`/destinations/${slug}`}>{list[0].destination}</Link></h2>{list[0].place !== list[0].destination && <p className="small muted">{list[0].place}</p>}
            <ul className="sights" style={{ marginTop: 10 }}>{list.map((x) => <li key={x.name}><h3>{x.name}</h3><p>{x.text}</p></li>)}</ul></section>
        ))}
      </div>
    </div>
  );
}
