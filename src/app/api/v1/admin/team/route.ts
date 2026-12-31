import { ApiError, audit, body, requireOwner, route } from "@/lib/api";
import { query } from "@/lib/db";
import { teamInput } from "@/lib/schemas";
import { checkSecondStep } from "@/lib/second-step";

/** Gives, changes or removes an administrator. The owner confirms each change with a fresh code. */
export const PUT = route(async (req) => {
  const owner = await requireOwner();
  const i = await body(req, teamInput);
  await checkSecondStep(owner, i.code);
  const [t] = await query<{ id: string; role: string }>("SELECT id, role FROM users WHERE email = $1", [i.email]);
  if (!t) throw new ApiError(404, "No account uses that email.", { email: "They need to register first." });
  if (t.role === "super_admin") throw new ApiError(403, "The owner's own role can't be changed here.");
  const role = i.permissions.length ? "admin" : "customer";
  await query("UPDATE users SET role = $1, permissions = $2 WHERE id = $3", [role, i.permissions, t.id]);
  // They sign in again, so nothing continues with the old rights.
  await query("DELETE FROM sessions WHERE user_id = $1", [t.id]);
  await audit(owner, role === "admin" ? "team.set" : "team.remove", i.email, { permissions: i.permissions.join(" ") });
  return { role };
});
