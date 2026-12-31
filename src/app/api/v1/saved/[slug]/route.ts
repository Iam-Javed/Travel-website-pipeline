import { ApiError, requireUser, route } from "@/lib/api";
import { query } from "@/lib/db";
type P = { slug: string };
export const PUT = route<P>(async (_req, { slug }) => {
  const u = await requireUser();
  if (!(await query("SELECT 1 FROM destinations WHERE slug = $1", [slug])).length) throw new ApiError(404, "We don't have that destination.");
  await query("INSERT INTO saved_destinations(user_id, destination_slug) VALUES ($1, $2) ON CONFLICT DO NOTHING", [u.id, slug]);
  return { saved: true };
});
export const DELETE = route<P>(async (_req, { slug }) => {
  const u = await requireUser();
  await query("DELETE FROM saved_destinations WHERE user_id = $1 AND destination_slug = $2", [u.id, slug]);
  return { saved: false };
});
