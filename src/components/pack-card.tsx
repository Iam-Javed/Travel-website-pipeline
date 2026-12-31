import { FastLink as Link } from "@/components/fast-link";
import { ViewTransition } from "react";
import { shot } from "@/lib/photos";
import { Pending } from "./pending";
import { PlaceView } from "./place-view";
import type { Package } from "@/lib/catalog";
import { inr } from "@/lib/format";

export function PackCard({ p, as: H = "h3" }: { p: Package; as?: "h2" | "h3" }) {
  return (
    <Link href={`/packages/${p.slug}`} className="pack"><Pending />
      <ViewTransition name={`pack-${p.slug}`} share="photo-move" default="none"><span className="card-view"><PlaceView slug={p.destination_slug} photo={p.photo ? shot(p.photo) : null} sizes="(max-width: 640px) 100vw, 60vw" /></span></ViewTransition>
      <div>
        <H>{p.title}</H>
        <p>{p.days} days, {p.nights} nights. From {inr(p.price_inr)}</p>
      </div>
    </Link>
  );
}
