import { body, clientIp, rateLimit, route } from "@/lib/api";
import { query } from "@/lib/db";
import { vitalsInput } from "@/lib/schemas";
export const POST = route(async (req) => {
  await rateLimit(`vitals:${clientIp(req)}`, 600, 10);
  const v = await body(req, vitalsInput);
  await query("INSERT INTO web_vitals(metric, value, page, device) VALUES ($1, $2, $3, $4)", [v.metric, v.value, v.page, v.device]);
  return { ok: true };
});
