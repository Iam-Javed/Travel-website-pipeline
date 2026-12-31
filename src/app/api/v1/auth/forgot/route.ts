import { ApiError, body, clientIp, rateLimit, route } from "@/lib/api";
import { query } from "@/lib/db";
import { mailLink } from "@/lib/email-links";
import { mailOn } from "@/lib/mail";
import { emailOnly } from "@/lib/schemas";
/** Always answers the same, so it can't be used to find out who has an account. */
export const POST = route(async (req) => {
  if (!mailOn()) throw new ApiError(503, "Password reset by email isn't set up yet.");
  const { email } = await body(req, emailOnly);
  await rateLimit(`forgot:${clientIp(req)}`, 10, 60);
  await rateLimit(`forgot-email:${email}`, 3, 60);
  const [u] = await query<{ id: string; email: string; name: string }>("SELECT id, email, name FROM users WHERE email = $1", [email]);
  if (u) await mailLink(u, "reset");
  return { ok: true };
});
