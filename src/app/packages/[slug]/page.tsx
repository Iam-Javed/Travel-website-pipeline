import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { EnquiryForm } from "@/components/enquiry-form";
import { Photo } from "@/components/photo";
import { Scene } from "@/components/scene";
import { currentUser } from "@/lib/auth";
import { getPackage } from "@/lib/catalog";
import { shot } from "@/lib/photos";
import { inr } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPackage((await params).slug);
  return p ? { title: p.title, description: p.summary } : {};
}
const List = ({ title, items }: { title: string; items: string[] }) =>
  items.length ? <section><h2>{title}</h2><ul className="ticks" style={{ marginTop: 12 }}>{items.map((i) => <li key={i}>{i}</li>)}</ul></section> : null;

export default async function Page({ params }: Props) {
  const p = await getPackage((await params).slug);
  if (!p) notFound();
  const user = await currentUser();
  return (
    <>
      <div className="immersive">
        <ViewTransition name={`pack-${p.slug}`} share="photo-move" default="none"><div className="strip">{p.photo ? <Photo photo={shot(p.photo)} sizes="100vw" first /> : <Scene slug={p.destination_slug} first />}</div></ViewTransition>
        <div className="hero-shade" aria-hidden="true" />
        <div className="wrap hero-text"><p className="hero-place">{p.destination}</p><h1 className="huge long">{p.title}</h1></div>
      </div>
      <div className="page-sheet">
      <div className="wrap split">
        <div style={{ display: "grid", gap: "var(--s6)" }}>
          <div className="stack">
            <p className="lead">{p.summary}</p>
            <p className="sum">From {inr(p.price_inr)}</p>
            <p className="muted">{p.days} days, {p.nights} nights in <Link href={`/destinations/${p.destination_slug}`}>{p.destination}</Link>. This is a starting price; dates, group size and hotel change it.</p>
          </div>
          {p.itinerary.length > 0 && <section><h2>Day by day</h2><ol className="days" style={{ marginTop: 8 }}>{p.itinerary.map((i) => <li key={i}>{i}</li>)}</ol></section>}
          <List title="Included" items={p.inclusions} />
          <List title="Not included" items={p.exclusions} />
          {p.inclusions.length === 0 && <p className="notice">What&apos;s included will be listed in your quote. Ask about flights, meals and visas in your message if they matter to you.</p>}
        </div>
        <aside className="panel stack"><h2>Ask for a quote</h2><EnquiryForm user={user && { name: user.name, email: user.email }} packageId={p.id} /></aside>
      </div>
      </div>
    </>
  );
}
