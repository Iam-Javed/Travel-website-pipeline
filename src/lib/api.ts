import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { can, currentUser, type Permission, type User } from "./auth";
import { query } from "./db";

export class ApiError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) { super(message); }
}

type Ctx<P> = { params: Promise<P> };
/** Wraps a route: consistent JSON errors, and a same-site check on everything that changes data. */
export function route<P = object>(fn: (req: Request, params: P) => Promise<unknown>) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      if (req.method !== "GET") checkOrigin(req);
      const data = await fn(req, await ctx.params);
      return NextResponse.json({ data }, { headers: { "Cache-Control": "no-store" } });
    } catch (e) {
      if (e instanceof ZodError) {
        const fields = Object.fromEntries(e.issues.map((i) => [i.path.join("."), i.message]));
        return NextResponse.json({ error: { message: "Check the highlighted fields.", fields } }, { status: 422 });
      }
      if (e instanceof ApiError) {
        return NextResponse.json({ error: { message: e.message, fields: e.fields } }, { status: e.status });
      }
      console.error(e);
      return NextResponse.json({ error: { message: "Something went wrong on our side. Try again in a minute." } }, { status: 500 });
    }
  };
}

function checkOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const allowed = process.env.APP_ORIGIN;
  const ok = allowed ? origin === allowed : !!origin && URL.canParse(origin) && new URL(origin).host === req.headers.get("host");
  if (!ok) throw new ApiError(403, "This request did not come from the Let's Travel site.");
}

export async function body<T>(req: Request, schema: ZodType<T>): Promise<T> {
  const text = await req.text();
  if (text.length > 50_000) throw new ApiError(413, "That is too much text to send at once.");
  let json: unknown;
  try { json = JSON.parse(text); } catch { throw new ApiError(400, "The request was not valid JSON."); }
  return schema.parse(json);
}

/** Password accepted, second step maybe still to come. Only the security routes use this directly. */
export async function requireSession(): Promise<User> {
  const u = await currentUser();
  if (!u) throw new ApiError(401, "Sign in first.");
  return u;
}
export async function requireUser(): Promise<User> {
  const u = await requireSession();
  if (u.mfa_on && !u.mfa) throw new ApiError(403, "Enter your authenticator code first.");
  return u;
}
export async function requirePermission(p: Permission): Promise<User> {
  const u = await requireUser();
  if (!can(u, p)) throw new ApiError(403, "Your account can't do this.");
  return u;
}
export async function requireOwner(): Promise<User> {
  const u = await requireUser();
  if (u.role !== "super_admin" || !u.mfa) throw new ApiError(403, "Only the platform owner can do this.");
  return u;
}

export const clientIp = (req: Request) =>
  req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "direct";

export async function rateLimit(key: string, max: number, minutes: number) {
  const [r] = await query<{ hits: number }>(
    `INSERT INTO rate_limits(key, hits, resets_at) VALUES ($1, 1, now() + make_interval(mins => $2::int))
     ON CONFLICT (key) DO UPDATE SET
       hits = CASE WHEN rate_limits.resets_at < now() THEN 1 ELSE rate_limits.hits + 1 END,
       resets_at = CASE WHEN rate_limits.resets_at < now() THEN excluded.resets_at ELSE rate_limits.resets_at END
     RETURNING hits`, [key, minutes]);
  if (r.hits > max) throw new ApiError(429, `Too many attempts. Try again in ${minutes} minutes.`);
}

export const audit = (actor: User, action: string, target: string, detail: object = {}) =>
  query("INSERT INTO audit_log(actor_id, action, target, detail) VALUES ($1, $2, $3, $4)", [actor.id, action, target, JSON.stringify(detail)]);
