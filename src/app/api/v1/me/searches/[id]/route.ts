import { z } from "zod";
import { requireUser, route } from "@/lib/api";
import { query } from "@/lib/db";
export const DELETE = route<{ id: string }>(async (_r, { id }) => {
  const u = await requireUser();
  await query("DELETE FROM saved_searches WHERE id = $1 AND user_id = $2", [z.uuid().parse(id), u.id]);
  return { ok: true };
});
