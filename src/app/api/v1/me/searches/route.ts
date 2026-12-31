import { ApiError, body, requireUser, route } from "@/lib/api";
import { query } from "@/lib/db";
import { searchLabel } from "@/lib/format";
import { savedSearchInput } from "@/lib/schemas";
export const POST = route(async (req) => {
  const u = await requireUser();
  const { filters } = await body(req, savedSearchInput);
  const label = searchLabel(filters);
  if (!label) throw new ApiError(422, "Choose at least one filter first.");
  const [{ n }] = await query<{ n: number }>("SELECT count(*)::int AS n FROM saved_searches WHERE user_id = $1", [u.id]);
  if (n >= 30) throw new ApiError(409, "You can keep up to 30 searches. Remove one first.");
  await query("INSERT INTO saved_searches(user_id, label, filters) VALUES ($1, $2, $3) ON CONFLICT (user_id, label) DO UPDATE SET filters = excluded.filters", [u.id, label, JSON.stringify(filters)]);
  return { ok: true };
});
