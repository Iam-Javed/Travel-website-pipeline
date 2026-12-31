import { ApiError, audit, body, rateLimit, requireUser, route } from "@/lib/api";
import { sha } from "@/lib/auth";
import { query } from "@/lib/db";
import { ownerInput } from "@/lib/schemas";

/** Turns the invited person into the owner. Needs all of: their account, the mailed link, and two-step sign-in. */
export const POST = route(async (req) => {
  const u = await requireUser();
  await rateLimit(`owner:${u.id}`, 10, 60);
  const { token } = await body(req, ownerInput);
  if (!u.mfa) throw new ApiError(403, "Set up two-step sign-in first.");
  const refused = new ApiError(403, "This link isn't valid for this account. It may be used, expired, or meant for another email.");
  // One statement, so the invitation can't be spent without the role being given, or twice.
  const [made] = await query(
    `WITH claim AS (
       UPDATE owner_claim SET used_at = now()
       WHERE id = 1 AND token_hash = $1 AND email = $2 AND used_at IS NULL AND expires_at > now()
         AND NOT EXISTS (SELECT 1 FROM users WHERE role = 'super_admin')
       RETURNING email)
     UPDATE users SET role = 'super_admin', permissions = '{}', email_verified_at = now()
     FROM claim WHERE users.id = $3 AND users.email = claim.email RETURNING users.id`, [sha(token), u.email, u.id]);
  if (!made) throw refused;
  await audit(u, "owner.claimed", u.email);
  return { ok: true };
});
