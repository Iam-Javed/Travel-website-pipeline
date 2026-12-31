import { ApiError, body, clientIp, rateLimit, requireUser, route } from "@/lib/api";
import { query } from "@/lib/db";
import { mailLink, takeLink } from "@/lib/email-links";
import { mailOn } from "@/lib/mail";
import { tokenInput } from "@/lib/schemas";
export const POST = route(async (req) => {
  await rateLimit(`verify:${clientIp(req)}`, 30, 60);
  const id = await takeLink((await body(req, tokenInput)).token, "verify");
  if (!id) throw new ApiError(403, "This link was already used or has expired. You can send a new one from your account.");
  await query("UPDATE users SET email_verified_at = COALESCE(email_verified_at, now()) WHERE id = $1", [id]);
  return { ok: true };
});
/** Sends a new link. */
export const PUT = route(async () => {
  const u = await requireUser();
  if (!mailOn()) throw new ApiError(503, "Email isn't set up yet.");
  await rateLimit(`verify-send:${u.id}`, 3, 60);
  await mailLink(u, "verify");
  return { ok: true };
});
