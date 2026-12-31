import { FastLink as Link } from "@/components/fast-link";
import { ViewTransition } from "react";
import { shot } from "@/lib/photos";
import { Pending } from "./pending";
import { Photo } from "./photo";
import type { Package } from "@/lib/catalog";
import { inr } from "@/lib/format";

export function PackCard({ p, as: H = "h3" }: { p: Package; as?: "h2" | "h3" }) {
  return (
    <Link href={`/packages/${p.slug}`} className="pack"><Pending />
      {p.photo && <ViewTransition name={`pack-${p.slug}`} share="photo-move" default="none"><Photo photo={shot(p.photo)} sizes="(max-width: 640px) 100vw, 60vw" decorative /></ViewTransition>}
      <div>
        <H>{p.title}</H>
        <p>{p.days} days, {p.nights} nights. From {inr(p.price_inr)}</p>
      </div>
    </Link>
  );
}
