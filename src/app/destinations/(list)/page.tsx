import type { Metadata } from "next";
import Link from "next/link";
import { Board } from "@/components/board";
import { FilterSheet } from "@/components/filters";
import { Pending } from "@/components/pending";
import { searchDestinations } from "@/lib/catalog";
import { inr, plural } from "@/lib/format";
import { MONTHS, searchInput } from "@/lib/schemas";

export const metadata: Metadata = { title: "Destinations" };
type Query = Promise<Record<string, string | string[] | undefined>>;

export default async function Page({ searchParams }: { searchParams: Query }) {
  const s = searchInput.parse(await searchParams);
  const r = await searchDestinations(s);
  const link = (page: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...s, page })) if (v) q.set(k, String(v));
    return `/destinations?${q}`;
  };
  return (
    <div className="wrap section">
      <div className="head"><h1>Destinations</h1>
        <p role="status">{plural(r.total, "place")}{s.month ? ` good in ${MONTHS[s.month - 1]}` : ""}{s.budget ? ` within ${inr(s.budget)} a person` : ""}</p>
      </div>
      <div className="results">
        <FilterSheet s={s} />
        <div>
          {r.items.length === 0 ? (
            <div className="notice stack">
              <h2>No place matches all of that</h2>
              <p>{s.budget ? "A higher budget or fewer days usually opens it up." : "Try another month, or a different type of place."}</p>
              <Link className="button plain" href="/destinations">Clear all filters</Link>
            </div>
          ) : (
            <div className="places">
              {r.items.map((d) => {
                const days = s.days ?? d.ideal_days;
                return (
                  <article className="place" key={d.slug}>
                    <h2><Link href={`/destinations/${d.slug}`} aria-label={`${d.name}, ${d.place}`}><Board place={d} /><Pending /></Link></h2>
                    <p>{d.summary}</p>
                    <p className="facts">{d.place === d.name ? "" : `${d.place}. `}{plural(days, "day")} from about {inr(d.budget_low * days)} a person</p>
                  </article>
                );
              })}
            </div>
          )}
          {r.pages > 1 && (
            <nav className="pager" aria-label="Pages">
              {r.page > 1 && <Link className="button plain" href={link(r.page - 1)}>Previous</Link>}
              <span>Page {r.page} of {r.pages}</span>
              {r.page < r.pages && <Link className="button plain" href={link(r.page + 1)}>Next</Link>}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
