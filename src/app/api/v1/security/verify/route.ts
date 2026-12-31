import { audit, body, requireSession, route } from "@/lib/api";
import { endSession, startSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { hashCode, newRecoveryCodes } from "@/lib/mfa";
import { codeInput } from "@/lib/schemas";
import { checkSecondStep } from "@/lib/second-step";

/** Confirms a code. The first one switches two-step sign-in on and returns the recovery codes, once. */
export const POST = route(async (req) => {
  const u = await requireSession();
  const { code } = await body(req, codeInput);
  await checkSecondStep(u, code);
  let codes: string[] | undefined;
  if (!u.mfa_on) {
    codes = newRecoveryCodes();
    await query("DELETE FROM mfa_recovery_codes WHERE user_id = $1", [u.id]);
    await query("INSERT INTO mfa_recovery_codes(user_id, code_hash) SELECT $1::uuid, unnest($2::text[])", [u.id, codes.map(hashCode)]);
    await query("UPDATE users SET mfa_on = true WHERE id = $1", [u.id]);
    // Sessions from before this step can't be trusted with it.
    await query("DELETE FROM sessions WHERE user_id = $1", [u.id]);
    await audit(u, "security.second-step-on", u.email);
  }
  await endSession();
  await startSession(u.id, true);
  return { codes };
});
