// Usage: npm run admin:grant -- person@example.com
// Admin rights are only ever given from the server's command line, never from the website.
import { getDb } from "../src/lib/db.ts";
const email = process.argv[2]?.trim().toLowerCase();
if (!email) { console.error("Give the email of an existing account."); process.exit(1); }
const db = await getDb();
const { rows } = await db.query<{ id: string }>("UPDATE users SET role = 'admin' WHERE email = $1 RETURNING id", [email]);
if (rows[0]) await db.query("INSERT INTO audit_log(action, target) VALUES ('admin.grant', $1)", [rows[0].id]);
console.log(rows[0] ? `${email} is now an administrator.` : `No account uses ${email}. Register on the site first.`);
await db.close();
process.exit(rows[0] ? 0 : 1);
