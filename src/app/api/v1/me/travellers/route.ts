import { ApiError, body, requireUser, route } from "@/lib/api";
import { query } from "@/lib/db";
import { travellerInput } from "@/lib/schemas";
export const POST = route(async (req) => {
  const u = await requireUser();
  const t = await body(req, travellerInput);
  const [{ n }] = await query<{ n: number }>("SELECT count(*)::int AS n FROM travellers WHERE user_id = $1", [u.id]);
  if (n >= 20) throw new ApiError(409, "You can keep up to 20 travellers.");
  await query("INSERT INTO travellers(user_id, name, age_group, needs) VALUES ($1, $2, $3, $4)", [u.id, t.name, t.ageGroup, t.needs]);
  return { ok: true };
});
