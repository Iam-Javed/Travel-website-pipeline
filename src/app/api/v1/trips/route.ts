import { ApiError, body, requireUser, route } from "@/lib/api";
import { allDestinations, getDestination } from "@/lib/catalog";
import { query } from "@/lib/db";
import { plural } from "@/lib/format";
import { tripNew } from "@/lib/schemas";
import { draftDays, draftFrom } from "@/lib/trips";

export const POST = route(async (req) => {
  const u = await requireUser();
  const i = await body(req, tripNew);
  const [{ n }] = await query<{ n: number }>("SELECT count(*)::int AS n FROM trips WHERE user_id = $1", [u.id]);
  if (n >= 50) throw new ApiError(409, "You have 50 trips. Delete one to add another.");
  let t: NonNullable<ReturnType<typeof draftFrom>>;
  if (i.destination) {
    const d = await getDestination(i.destination);
    if (!d) throw new ApiError(404, "We don't have that destination.");
    t = { destination: d, days: draftDays(d, d.ideal_days), travellers: 2, budget: null, notes: "", title: `${d.name}, ${plural(d.ideal_days, "day")}` };
  } else {
    const made = draftFrom(i.describe!, await allDestinations());
    if (!made) throw new ApiError(422, "No place on this site fits that.", { describe: "Name a place, or try a higher budget or another month." });
    t = made;
  }
  const [row] = await query<{ id: string }>(
    "INSERT INTO trips(user_id, destination_slug, title, travellers, budget_inr, days, notes) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id",
    [u.id, t.destination.slug, t.title, t.travellers, t.budget, JSON.stringify(t.days), t.notes]);
  return { next: `/trips/${row.id}` };
});
