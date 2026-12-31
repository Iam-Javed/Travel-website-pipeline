import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Board } from "@/components/board";
import { Budget } from "@/components/budget";
import { EnquiryForm } from "@/components/enquiry-form";
import { ActionButton } from "@/components/small-actions";
import { SaveButton } from "@/components/save-button";
import { currentUser } from "@/lib/auth";
import { getDestination, listPackages } from "@/lib/catalog";
import { query } from "@/lib/db";
import { inr } from "@/lib/format";
import { MONTHS } from "@/lib/schemas";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await getDestination((await params).slug);
  return d ? { title: `${d.name}, ${d.place}`, description: d.summary } : {};
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const d = await getDestination(slug);
  if (!d) notFound();
  const [user, packs] = await Promise.all([currentUser(), listPackages({ destination: slug })]);
  const saved = !!user && (await query("SELECT 1 FROM saved_destinations WHERE user_id = $1 AND destination_slug = $2", [user.id, slug])).length > 0;
  return (
    <>
      {d.photo && <Image className="banner" src={d.photo} alt={`${d.name}, ${d.place}`} width={2000} height={1333} sizes="100vw" preload />}
      <div className={`wrap ${d.photo ? "" : "section"}`}>
        <div className={`title-row ${d.photo ? "over" : ""}`}>
          <Board place={d} as="h1" />
          <p className="lead">{d.summary}</p>
        </div>
      </div>
      <div className="wrap split" style={{ paddingTop: "var(--s6)" }}>
        <div className="stack" style={{ display: "grid", gap: "var(--s6)" }}>
          <section>
            <h2>When to go</h2>
            <ol className="months" style={{ marginTop: 14 }}>
              {MONTHS.map((m, i) => { const good = d.best_months.includes(i + 1); return (
                <li key={m} className={good ? "good" : ""}><span aria-hidden="true">{m[0]}</span><span className="sr">{m}: {good ? "good time" : "not ideal"}</span></li>
              ); })}
            </ol>
            <p className="small muted" style={{ marginTop: 8 }}>Yellow months are the better ones.</p>
          </section>
          {d.note && <p className="notice"><strong>Before you go: </strong>{d.note}</p>}
          <section><h2>What to see</h2>
            <ul className="sights" style={{ marginTop: 14 }}>{d.sights.map((s) => <li key={s.name}><h3>{s.name}</h3><p>{s.text}</p></li>)}</ul>
          </section>
          <section><h2>A {d.ideal_days}-day outline</h2>
            <ol className="days" style={{ marginTop: 8 }}>{d.outline.map((o) => <li key={o}>{o}</li>)}</ol>
          </section>
          <section><h2>Getting there and around</h2>
            <dl className="terms" style={{ marginTop: 14 }}><div><dt>Getting there</dt><dd>{d.getting_there}</dd></div><div><dt>Getting around</dt><dd>{d.getting_around}</dd></div></dl>
          </section>
          {packs.length > 0 && <section><h2>Packages here</h2>
            <ul className="stack" style={{ marginTop: 14 }}>{packs.map((p) => <li key={p.id}><Link href={`/packages/${p.slug}`}>{p.title}</Link>, {p.days} days, from {inr(p.price_inr)}</li>)}</ul></section>}
        </div>
        <aside className="stack">
          <div className="actions">{user && <ActionButton url="/api/v1/trips" data={{ destination: slug }} busy="Planning">Plan this trip</ActionButton>}<SaveButton slug={slug} saved={saved} signedIn={!!user} /></div>
          <p><Link href={`/compare?a=${slug}`}>Compare with another place</Link></p>
          <Budget low={d.budget_low} high={d.budget_high} ideal={d.ideal_days} />
          <div className="panel stack"><h2>Ask for a quote</h2><EnquiryForm user={user && { name: user.name, email: user.email }} destination={slug} /></div>
        </aside>
      </div>
    </>
  );
}
