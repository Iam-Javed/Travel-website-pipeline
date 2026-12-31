import { randomBytes } from "node:crypto";
import { sha } from "./auth";
import { query } from "./db";
import { sendLater, site } from "./mail";

type Purpose = "verify" | "reset";
export async function mailLink(user: { id: string; email: string; name: string }, purpose: Purpose) {
  const token = randomBytes(32).toString("base64url");
  await query("DELETE FROM email_links WHERE expires_at < now() OR (user_id = $1 AND purpose = $2)", [user.id, purpose]);
  await query("INSERT INTO email_links(token_hash, user_id, purpose, expires_at) VALUES ($1, $2, $3, now() + make_interval(hours => $4::int))", [sha(token), user.id, purpose, purpose === "reset" ? 1 : 48]);
  if (purpose === "reset") sendLater(user.email, "Reset your password", `Hi ${user.name},\n\nUse this link within an hour to choose a new password:\n${site()}/reset#${token}\n\nIf you didn't ask for it, ignore this email. Your password stays as it is.`);
  else sendLater(user.email, "Confirm your email address", `Hi ${user.name},\n\nOpen this link to confirm that this address is yours:\n${site()}/verify#${token}\n\nIf you didn't create an account, ignore this email.`);
}
/** Each link works once. */
export const takeLink = async (token: string, purpose: Purpose) =>
  (await query<{ user_id: string }>("DELETE FROM email_links WHERE token_hash = $1 AND purpose = $2 AND expires_at > now() RETURNING user_id", [sha(token), purpose]))[0]?.user_id;
