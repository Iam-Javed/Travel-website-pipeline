import { ApiError, rateLimit } from "./api";
import type { User } from "./auth";
import { query } from "./db";
import { hashCode, matchStep, open } from "./mfa";

/** Checks an authenticator code or a recovery code. Each one works once. */
export async function checkSecondStep(user: User, code: string) {
  await rateLimit(`mfa:${user.id}`, 6, 15);
  // Only wrong codes count towards the limit.
  const accepted = () => query("DELETE FROM rate_limits WHERE key = $1", [`mfa:${user.id}`]);
  const clean = code.replace(/\s/g, "");
  const [row] = await query<{ mfa_secret: string | null }>("SELECT mfa_secret FROM users WHERE id = $1", [user.id]);
  if (row?.mfa_secret && /^\d{6}$/.test(clean)) {
    const step = matchStep(open(row.mfa_secret), clean);
    // The condition makes a code single-use, even if two requests arrive together.
    if (step !== null && (await query("UPDATE users SET mfa_last_step = $1 WHERE id = $2 AND mfa_last_step < $1 RETURNING 1", [step, user.id])).length) return void (await accepted());
  } else if (clean.length >= 12 && (await query("DELETE FROM mfa_recovery_codes WHERE user_id = $1 AND code_hash = $2 RETURNING 1", [user.id, hashCode(clean)])).length) {
    return void (await accepted());
  }
  throw new ApiError(401, "That code didn't work. Wait for the next one and try again.", { code: "Not accepted." });
}
