import { ApiError, body, clientIp, rateLimit, route } from "@/lib/api";
import { hashPassword } from "@/lib/auth";
import { query } from "@/lib/db";
import { takeLink } from "@/lib/email-links";
import { resetInput } from "@/lib/schemas";
export const POST = route(async (req) => {
  await rateLimit(`reset:${clientIp(req)}`, 20, 60);
  const i = await body(req, resetInput);
  const id = await takeLink(i.token, "reset");
  if (!id) throw new ApiError(403, "This link was already used or has expired. Ask for a new one.");
  // Opening the mailed link also proves the address. Two-step sign-in stays on.
  await query("UPDATE users SET password_hash = $1, email_verified_at = COALESCE(email_verified_at, now()) WHERE id = $2", [await hashPassword(i.password), id]);
  await query("DELETE FROM sessions WHERE user_id = $1", [id]);
  return { ok: true };
});
