import { ApiError, body, clientIp, rateLimit, route } from "@/lib/api";
import { hashPassword, startSession } from "@/lib/auth";
import { mailLink } from "@/lib/email-links";
import { mailOn } from "@/lib/mail";
import { query } from "@/lib/db";
import { registerInput } from "@/lib/schemas";
export const POST = route(async (req) => {
  await rateLimit(`register:${clientIp(req)}`, 20, 60);
  const i = await body(req, registerInput);
  const [u] = await query<{ id: string }>(
    "INSERT INTO users(name, email, password_hash) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING RETURNING id",
    [i.name, i.email, await hashPassword(i.password)]);
  if (!u) throw new ApiError(409, "That email already has an account.", { email: "Already registered. Sign in instead." });
  await startSession(u.id);
  if (mailOn()) await mailLink({ id: u.id, email: i.email, name: i.name }, "verify");
  return { ok: true };
});
