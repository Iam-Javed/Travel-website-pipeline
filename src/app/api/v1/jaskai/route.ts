import { body, requireUser, route } from "@/lib/api";
import { query } from "@/lib/db";
import { answer, connected, getConfig } from "@/lib/jaskai";
import { chatInput, voiceInput, type JaskaiSession } from "@/lib/schemas";

export const maxDuration = 40;
/** Starts the assistant for a signed-in customer. Only a confirmed session gets a greeting. */
export const GET = route(async (): Promise<JaskaiSession | { off: true }> => {
  const u = await requireUser();
  const cfg = await getConfig();
  if (!cfg.enabled) return { off: true };
  const [row] = await query<{ voice: object }>("SELECT voice FROM users WHERE id = $1", [u.id]);
  const prefs = voiceInput.safeParse(row.voice);
  return {
    name: u.name.split(" ")[0], welcome: cfg.welcome, connected: connected(), prefs: prefs.success ? prefs.data : {},
    voice: cfg.voice, autoGreet: cfg.autoGreet, rate: cfg.rate, languages: cfg.languages,
  };
});
export const POST = route(async (req) => {
  const u = await requireUser();
  const i = await body(req, chatInput);
  return answer(u, i.messages, i.page, i.lang);
});
/** Remembers the customer's own voice choices on every device. */
export const PATCH = route(async (req) => {
  const u = await requireUser();
  await query("UPDATE users SET voice = voice || $1::jsonb WHERE id = $2", [JSON.stringify(await body(req, voiceInput)), u.id]);
  return { ok: true };
});
