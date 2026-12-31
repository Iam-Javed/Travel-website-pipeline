import { ApiError, body, rateLimit, requireUser, route } from "@/lib/api";
import { endSession, verifyPassword } from "@/lib/auth";
import { query } from "@/lib/db";
import { passwordInput, profileInput } from "@/lib/schemas";

export const PUT = route(async (req) => {
  const u = await requireUser();
  await query("UPDATE users SET name = $1 WHERE id = $2", [(await body(req, profileInput)).name, u.id]);
  return { ok: true };
});
/** Everything held about this person. */
export const GET = route(async () => {
  const u = await requireUser();
  const mine = (sql: string) => query(sql, [u.id]);
  const [profile, travellers, trips, saved, enquiries, jaskai, searches] = await Promise.all([
    mine("SELECT name, email, created_at, email_verified_at, voice FROM users WHERE id = $1"), mine("SELECT name, age_group, needs FROM travellers WHERE user_id = $1"),
    mine("SELECT title, start_date, travellers, budget_inr, days, notes, updated_at FROM trips WHERE user_id = $1"), mine("SELECT destination_slug, created_at FROM saved_destinations WHERE user_id = $1"),
    mine("SELECT e.ref, e.name, e.email, e.phone, e.travellers, e.travel_month, e.message, e.status, e.created_at, q.total_inr, q.details, q.status AS quote_status FROM enquiries e LEFT JOIN quotes q ON q.enquiry_id = e.id WHERE e.user_id = $1"),
    mine("SELECT created_at, page, outcome, question, answer FROM jaskai_calls WHERE user_id = $1"),
    mine("SELECT label, filters FROM saved_searches WHERE user_id = $1"),
  ]);
  return { profile: profile[0], travellers, trips, saved, enquiries, jaskai, searches };
});
export const DELETE = route(async (req) => {
  const u = await requireUser();
  await rateLimit(`delete:${u.id}`, 5, 15);
  const { password } = await body(req, passwordInput);
  const [row] = await query<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = $1", [u.id]);
  if (!(await verifyPassword(password, row.password_hash))) throw new ApiError(401, "That password isn't right.", { password: "Not right." });
  if (u.role !== "customer") throw new ApiError(403, "An administrator's account can't be deleted. The owner has to remove the role first.");
  await query("DELETE FROM enquiries WHERE user_id = $1", [u.id]);
  await query("UPDATE audit_log SET target = 'deleted account' WHERE target = $1", [u.email]);
  await query("DELETE FROM users WHERE id = $1", [u.id]);
  await endSession();
  return { ok: true };
});
