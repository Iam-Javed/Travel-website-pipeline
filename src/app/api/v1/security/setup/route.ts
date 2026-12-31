import { renderSVG } from "uqr";
import { ApiError, body, rateLimit, requireSession, route } from "@/lib/api";
import { verifyPassword } from "@/lib/auth";
import { query } from "@/lib/db";
import { newSecret, otpauth, seal } from "@/lib/mfa";
import { passwordInput } from "@/lib/schemas";

/** Step 1: hand out a new authenticator secret. It does nothing until a code from it is confirmed. */
export const POST = route(async (req) => {
  const u = await requireSession();
  await rateLimit(`mfa-setup:${u.id}`, 8, 15);
  const { password } = await body(req, passwordInput);
  if (u.mfa_on) throw new ApiError(409, "Two-step sign-in is already on.");
  const [row] = await query<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = $1", [u.id]);
  if (!(await verifyPassword(password, row.password_hash))) throw new ApiError(401, "That password isn't right.", { password: "Not right." });
  const secret = newSecret();
  await query("UPDATE users SET mfa_secret = $1, mfa_last_step = 0 WHERE id = $2 AND NOT mfa_on", [seal(secret), u.id]);
  return { secret, qr: renderSVG(otpauth(secret, u.email)) };
});
