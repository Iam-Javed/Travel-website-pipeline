import { ApiError, body, clientIp, rateLimit, route } from "@/lib/api";
import { startSession, verifyPassword } from "@/lib/auth";
import { query } from "@/lib/db";
import { loginInput } from "@/lib/schemas";
export const POST = route(async (req) => {
  const i = await body(req, loginInput);
  await rateLimit(`login:${clientIp(req)}:${i.email}`, 8, 15);
  await rateLimit(`login-email:${i.email}`, 30, 15);
  const [u] = await query<{ id: string; password_hash: string; role: string; mfa_on: boolean }>("SELECT id, password_hash, role, mfa_on FROM users WHERE email = $1", [i.email]);
  if (!(await verifyPassword(i.password, u?.password_hash))) throw new ApiError(401, "That email and password don't match.");
  await startSession(u.id);
  return { next: u.mfa_on || u.role !== "customer" ? "/security" : "/account" };
});
