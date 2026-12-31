import { audit, body, requirePermission, route } from "@/lib/api";
import { query } from "@/lib/db";
import { jaskaiInput } from "@/lib/schemas";
export const PUT = route(async (req) => {
  const admin = await requirePermission("jaskai");
  const c = await body(req, jaskaiInput);
  await query("UPDATE jaskai_settings SET config = $1::jsonb WHERE id = 1", [JSON.stringify(c)]);
  if (!c.retentionDays) await query("UPDATE jaskai_calls SET question = NULL, answer = NULL WHERE question IS NOT NULL");
  await audit(admin, "jaskai.settings", "jaskai", { on: c.enabled, model: c.model, tools: c.tools.join(" "), keep: c.retentionDays });
  return { ok: true };
});
