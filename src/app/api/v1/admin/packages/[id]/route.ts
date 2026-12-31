import { revalidateTag } from "next/cache";
import { z } from "zod";
import { ApiError, audit, body, requirePermission, route } from "@/lib/api";
import { query } from "@/lib/db";
import { packageInput } from "@/lib/schemas";

/** PUT /new creates a package; PUT /<id> replaces one. */
export const PUT = route<{ id: string }>(async (req, { id }) => {
  const admin = await requirePermission("packages");
  const p = await body(req, packageInput);
  if (!(await query("SELECT 1 FROM destinations WHERE slug = $1", [p.destinationSlug])).length)
    throw new ApiError(422, "Pick a destination from the list.", { destinationSlug: "Pick one from the list." });
  const isNew = id === "new";
  const target = isNew ? null : z.uuid().parse(id);
  if ((await query("SELECT 1 FROM packages WHERE slug = $1 AND id IS DISTINCT FROM $2::uuid", [p.slug, target])).length)
    throw new ApiError(409, "Another package already uses that web address.", { slug: "Already in use." });
  const v = [p.slug, p.destinationSlug, p.title, p.category, p.days, p.nights, p.priceInr, p.summary, p.inclusions, p.exclusions, p.itinerary, p.status];
  const [row] = isNew
    ? await query<{ id: string }>(
        `INSERT INTO packages(slug, destination_slug, title, category, days, nights, price_inr, summary, inclusions, exclusions, itinerary, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`, v)
    : await query<{ id: string }>(
        `UPDATE packages SET slug=$1, destination_slug=$2, title=$3, category=$4, days=$5, nights=$6, price_inr=$7, summary=$8,
         inclusions=$9, exclusions=$10, itinerary=$11, status=$12, updated_at=now() WHERE id=$13 RETURNING id`, [...v, target]);
  if (!row) throw new ApiError(404, "That package doesn't exist.");
  revalidateTag("catalog", { expire: 0 });
  await audit(admin, isNew ? "package.create" : "package.update", p.slug, { status: p.status, price: p.priceInr });
  return { id: row.id };
});
