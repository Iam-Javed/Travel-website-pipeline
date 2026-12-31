import { ApiError, body, rateLimit, requireUser, route } from "@/lib/api";
import { endSession, hashPassword, startSession, verifyPassword } from "@/lib/auth";
import { query } from "@/lib/db";
import { changePassword } from "@/lib/schemas";
/** Changing it signs out every other device. */
export const PUT = route(async (req) => {
  const u = await requireUser();
  await rateLimit(`password:${u.id}`, 8, 15);
  const i = await body(req, changePassword);
  const [row] = await query<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = $1", [u.id]);
  if (!(await verifyPassword(i.password, row.password_hash))) throw new ApiError(401, "Your current password isn't right.", { password: "Not right." });
  await query("UPDATE users SET password_hash = $1 WHERE id = $2", [await hashPassword(i.next), u.id]);
  await query("DELETE FROM sessions WHERE user_id = $1", [u.id]);
  await endSession();
  await startSession(u.id, u.mfa);
  return { ok: true };
});
