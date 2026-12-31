import { ViewTransition } from "react";
import type { Destination } from "@/lib/catalog";

type Props = { place: Pick<Destination, "slug" | "name" | "hindi" | "local_name" | "local_lang" | "elevation_m">; as?: "h1" | "p" };
/** A place's name the way a station writes it: local script, Hindi, English, and height above the sea. */
export function Board({ place, as: Name = "p" }: Props) {
  // The same board glides from the list to the page it opens.
  return (
    <ViewTransition name={`board-${place.slug}`} share="board-move" default="none">
    <div className="board">
      <p className="scripts">
        {place.local_name && <span lang={place.local_lang ?? undefined}>{place.local_name}</span>}
        <span lang="hi">{place.hindi}</span>
      </p>
      <Name className="latin">{place.name}</Name>
      <p className="height">About {place.elevation_m.toLocaleString("en-IN")} m above sea level</p>
    </div>
    </ViewTransition>
  );
}
