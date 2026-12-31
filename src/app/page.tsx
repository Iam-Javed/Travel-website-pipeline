import Form from "next/form";
import { FastLink as Link } from "@/components/fast-link";
import { connection } from "next/server";
import { HeroSlides } from "@/components/hero-slides";
import { PackCard } from "@/components/pack-card";
import { Pending } from "@/components/pending";
import { RecentSearches } from "@/components/small-actions";
import { PlaceInput } from "@/components/place-input";
import { getDestination, listPackages, searchDestinations } from "@/lib/catalog";
import { inr } from "@/lib/format";
import { shot } from "@/lib/photos";
import { MONTHS } from "@/lib/schemas";

export default async function Home() {
  await connection();
  const month = Number(new Intl.DateTimeFormat("en", { month: "numeric", timeZone: "Asia/Kolkata" }).format(new Date()));
  // People plan ahead, so show next month.
  const next = (month % 12) + 1;
  const [heroes, good, packs] = await Promise.all([
    Promise.all(["shimla", "agra", "london", "sydney"].map((x) => getDestination(x))),
    searchDestinations({ month: next, sort: "price", page: 1 }),
    listPackages(),
  ]);
  const slides = heroes.flatMap((d) => d?.photo ? [{ photo: shot(d.photo), place: { slug: d.slug, name: d.name, place: d.place, hindi: d.hindi, local_name: d.local_name, local_lang: d.local_lang, elevation_m: d.elevation_m } }] : []);
  return (
    <>
      {slides.length > 0 && <HeroSlides slides={slides} />}
      <section className="planner dark">
        <div className="wrap">
          <h1>Where can you go with the days and money you have?</h1>
          <Form action="/destinations">
            <PlaceInput />
            <div><label htmlFor="month">Month</label><select id="month" name="month" defaultValue=""><option value="">Any month</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></div>
            <div><label htmlFor="days">Days</label><input id="days" name="days" type="number" min={1} max={60} placeholder="Any" /></div>
            <div><label htmlFor="budget">Budget per person (₹)</label><input id="budget" name="budget" type="number" min={1} step="any" placeholder="Any" /></div>
            <button className="button yellow">Find places</button>
          </Form>
          <RecentSearches />
          <p className="hint">Budget covers your stay, food and local travel. The journey there is extra.</p>
        </div>
      </section>
      <section className="section wrap">
        <div className="head"><h2>Good in {MONTHS[next - 1]}</h2><Link href={`/destinations?month=${next}`}>All {good.total} places for {MONTHS[next - 1]}</Link></div>
        <ul className="departures">
          {good.items.slice(0, 6).map((d) => (
            <li key={d.slug}><Link href={`/destinations/${d.slug}`}>
              <strong>{d.name}</strong><Pending />
              <span className="why">{d.summary}</span>
              <span className="len">{d.ideal_days} days</span>
              <span className="cost">about {inr(d.budget_low)} a day</span>
            </Link></li>
          ))}
        </ul>
      </section>
      {packs.length > 0 && (
        <section className="wrap">
          <div className="head"><h2>Packages</h2><Link href="/packages">All packages</Link></div>
          <div className="packs">{packs.slice(0, 3).map((p) => <PackCard key={p.id} p={p} />)}</div>
        </section>
      )}
    </>
  );
}
