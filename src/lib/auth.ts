import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { query } from "./db";

export type User = { id: string; email: string; name: string; role: "customer" | "admin" };
const COOKIE = "lt_session";
const DAYS = 14;
const N = 2 ** 15;

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((ok, bad) =>
    scrypt(password, salt, 64, { N, r: 8, p: 1, maxmem: 128 * 1024 * 1024 }, (e, k) => (e ? bad(e) : ok(k))));

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64")}$${(await derive(password, salt)).toString("base64")}`;
}

const DUMMY = `scrypt$${Buffer.alloc(16).toString("base64")}$${Buffer.alloc(64).toString("base64")}`;
/** With no stored hash it still does the same work, so timing doesn't reveal which emails have accounts. */
export async function verifyPassword(password: string, stored: string | undefined) {
  const [, salt, key] = (stored ?? DUMMY).split("$");
  const same = timingSafeEqual(await derive(password, Buffer.from(salt, "base64")), Buffer.from(key, "base64"));
  return same && stored !== undefined;
}

const sha = (t: string) => createHash("sha256").update(t).digest("hex");

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + DAYS * 864e5);
  await query("DELETE FROM sessions WHERE expires_at < now()");
  await query("INSERT INTO sessions(token_hash, user_id, expires_at) VALUES ($1, $2, $3)", [sha(token), userId, expires.toISOString()]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", expires,
    secure: process.env.APP_ORIGIN?.startsWith("https://") ?? false,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await query("DELETE FROM sessions WHERE token_hash = $1", [sha(token)]);
  jar.delete(COOKIE);
}

export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [u] = await query<User>(
    `SELECT u.id, u.email, u.name, u.role FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`, [sha(token)]);
  return u ?? null;
});
