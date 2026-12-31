// The platform owner, managed only from the server's command line.
//   npm run owner -- invite             makes a one-time link for OWNER_EMAIL. Send it to that mailbox: opening it proves who they are.
//   npm run owner -- reset-second-step  recovery: the owner lost both the authenticator and the recovery codes.
import { createHash, randomBytes } from "node:crypto";
import { getDb } from "../src/lib/db.ts";

const email = process.env.OWNER_EMAIL?.trim().toLowerCase();
const site = process.env.APP_ORIGIN;
const fail = (m: string): never => { console.error(m); process.exit(1); };
if (!email || !site) fail("Set OWNER_EMAIL and APP_ORIGIN.");
const db = await getDb();
const [owner] = (await db.query<{ id: string; email: string }>("SELECT id, email FROM users WHERE role = 'super_admin'")).rows;

if (process.argv[2] === "invite") {
  // Running it again after the owner exists changes nothing.
  if (owner) { console.log(`There is already an owner: ${owner.email}. Nothing changed.`); }
  else {
    const token = randomBytes(32).toString("base64url");
    await db.query(
      `INSERT INTO owner_claim(id, email, token_hash, expires_at) VALUES (1, $1, $2, now() + interval '24 hours')
       ON CONFLICT (id) DO UPDATE SET email = excluded.email, token_hash = excluded.token_hash, expires_at = excluded.expires_at, used_at = NULL`,
      [email, createHash("sha256").update(token).digest("hex")]);
    // After the #, so the browser never sends it in an address that could be logged.
    console.log(`For ${email} only. Works once, for 24 hours:\n${site}/owner#${token}`);
  }
} else if (process.argv[2] === "reset-second-step") {
  if (!owner) fail("There is no owner yet.");
  await db.query("DELETE FROM mfa_recovery_codes WHERE user_id = $1", [owner.id]);
  await db.query("DELETE FROM sessions WHERE user_id = $1", [owner.id]);
  await db.query("UPDATE users SET mfa_on = false, mfa_secret = NULL WHERE id = $1", [owner.id]);
  await db.query("INSERT INTO audit_log(action, target) VALUES ('owner.second-step-reset', $1)", [owner.email]);
  console.log("Second step removed and every session ended. The owner must set it up again to reach the admin area.");
} else fail("Use: invite, or reset-second-step");
await db.close();
