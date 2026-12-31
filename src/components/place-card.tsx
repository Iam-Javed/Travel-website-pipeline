import { ViewTransition } from "react";
import type { Destination } from "@/lib/catalog";
import { inr, plural } from "@/lib/format";
import { shot } from "@/lib/photos";
import { FastLink } from "./fast-link";
import { Pending } from "./pending";
import { PlaceView } from "./place-view";

/** The picture grows into the top of the page it opens. */
export function PlaceCard({ d, days = d.ideal_days, as: H = "h2" }: { d: Destination; days?: number; as?: "h2" | "h3" }) {
  return (
    <FastLink href={`/destinations/${d.slug}`} className="card" aria-label={`${d.name}, ${d.place}. ${plural(days, "day")} from about ${inr(d.budget_low * days)} a person`}>
      <Pending />
      <ViewTransition name={`place-${d.slug}`} share="photo-move" default="none"><span className="card-view"><PlaceView slug={d.slug} photo={d.photo ? shot(d.photo) : null} sizes="(max-width: 640px) 80vw, 400px" /></span></ViewTransition>
      <span className="card-text">
        <span className="native" lang={d.local_lang ?? "hi"}>{d.local_name ?? d.hindi}</span>
        <H>{d.name}</H>
        <span>{d.place === d.name ? "" : `${d.place}. `}{plural(days, "day")}</span>
        <span className="from">from about <b>{inr(d.budget_low * days)}</b> a person</span>
      </span>
    </FastLink>
  );
}
