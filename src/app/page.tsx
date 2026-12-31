import { FastLink as Link } from "@/components/fast-link";
import { connection } from "next/server";
import { HeroSlides } from "@/components/hero-slides";
import { PackCard } from "@/components/pack-card";
import { RecentSearches } from "@/components/small-actions";
import { AskBand } from "@/components/ask-band";
import { PlaceCard } from "@/components/place-card";
import { SearchPanel } from "@/components/search-panel";
import { currentUser } from "@/lib/auth";
import { getDestination, listPackages, searchDestinations } from "@/lib/catalog";
import { shot } from "@/lib/photos";
import { MONTHS } from "@/lib/schemas";

export default async function Home() {
  await connection();
  const month = Number(new Intl.DateTimeFormat("en", { month: "numeric", timeZone: "Asia/Kolkata" }).format(new Date()));
  // People plan ahead, so show next month.
  const next = (month % 12) + 1;
  const [user, heroes, good, packs] = await Promise.all([
    currentUser(),
    Promise.all(["shimla", "agra", "london", "sydney"].map((x) => getDestination(x))),
    searchDestinations({ month: next, sort: "price", page: 1 }),
    listPackages(),
  ]);
  const slides = heroes.flatMap((d) => d?.photo ? [{ photo: shot(d.photo), slug: d.slug, name: d.name, place: d.place, native: d.local_name ?? d.hindi, lang: d.local_lang ?? "hi" }] : []);
  // A place already in the slideshow isn't repeated just below it.
  const rail = good.items.filter((d) => !slides.some((s) => s.slug === d.slug)).slice(0, 8);
  return (
    <>
      <HeroSlides slides={slides} />
      <div className="wrap lift">
        <h1 className="sr">Plan trips in India and abroad</h1>
        <SearchPanel />
        <RecentSearches />
      </div>
      <section className="section">
        <div className="wrap head"><h2>Good in {MONTHS[next - 1]}</h2><Link href={`/destinations?month=${next}`}>All {good.total}</Link></div>
        <div className="rail">{rail.map((d) => <PlaceCard key={d.slug} d={d} as="h3" />)}</div>
      </section>
      {packs.length > 0 && (
        <section className="wrap">
          <div className="head"><h2>Packages</h2><Link href="/packages">All packages</Link></div>
          <div className="packs">{packs.slice(0, 3).map((p) => <PackCard key={p.id} p={p} />)}</div>
        </section>
      )}
      <section className="wrap section"><AskBand signedIn={!!user} /></section>
    </>
  );
}
