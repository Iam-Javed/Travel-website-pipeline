import type { Metadata } from "next";
import { FastLink as Link } from "@/components/fast-link";
import { ViewTransition } from "react";
import { Board } from "@/components/board";
import { FilterSheet } from "@/components/filters";
import { Pending } from "@/components/pending";
import { ActionButton, RecentSearches } from "@/components/small-actions";
import { currentUser } from "@/lib/auth";
import { searchDestinations } from "@/lib/catalog";
import { inr, plural, searchLabel, searchLink } from "@/lib/format";
import { MONTHS, searchInput } from "@/lib/schemas";

export const metadata: Metadata = { title: "Destinations" };
type Query = Promise<Record<string, string | string[] | undefined>>;

export default async function Page({ searchParams }: { searchParams: Query }) {
  const s = searchInput.parse(await searchParams);
  const r = await searchDestinations(s);
  const link = (page: number) => searchLink({ ...s, page });
  const label = searchLabel(s);
  const user = await currentUser();
  return (
    <div className="wrap section">
      {label && r.total > 0 && <RecentSearches now={{ label, href: link(1) }} />}
      <div className="head"><h1>Destinations</h1>
        <p role="status">{plural(r.total, "place")}{s.month ? ` good in ${MONTHS[s.month - 1]}` : ""}{s.budget ? ` within ${inr(s.budget)} a person` : ""}</p>
      </div>
      <div className="results">
        <FilterSheet s={s} />
        <div>
          <p className="actions small" style={{ marginBottom: 16 }}><Link href="/attractions">Search attractions</Link><Link href="/compare">Compare places</Link>
            {user && label && <ActionButton url="/api/v1/me/searches" data={{ filters: s }} busy="Saving" done="Saved to your account." plain>Save this search</ActionButton>}</p>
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
                  <ViewTransition key={d.slug} enter="card-in" exit="card-out" default="card-move">
                  <article className="place">
                    <h2><Link href={`/destinations/${d.slug}`} aria-label={`${d.name}, ${d.place}`}><Board place={d} /><Pending /></Link></h2>
                    <p>{d.summary}</p>
                    <p className="facts">{d.place === d.name ? "" : `${d.place}. `}{plural(days, "day")} from about {inr(d.budget_low * days)} a person</p>
                  </article>
                  </ViewTransition>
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
