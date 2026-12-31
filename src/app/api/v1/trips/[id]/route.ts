import { z } from "zod";
import { ApiError, body, requireUser, route } from "@/lib/api";
import { query } from "@/lib/db";
import { reviseTrip } from "@/lib/jaskai";
import { tripAsk, tripSave } from "@/lib/schemas";
import { TRIP, type Trip } from "@/lib/trips";

export const maxDuration = 40;
type P = { id: string };
export const PUT = route<P>(async (req, { id }) => {
  const u = await requireUser();
  const t = await body(req, tripSave);
  const [row] = await query<{ version: number }>(
    `UPDATE trips SET title=$1, start_date=$2, travellers=$3, budget_inr=$4, days=$5, notes=$6, version=version+1, updated_at=now()
     WHERE id=$7 AND user_id=$8 AND version=$9 RETURNING version`,
    [t.title, t.startDate, t.travellers, t.budget, JSON.stringify(t.days), t.notes, z.uuid().parse(id), u.id, t.version]);
  if (row) return row;
  if ((await query("SELECT 1 FROM trips WHERE id = $1 AND user_id = $2", [id, u.id])).length) throw new ApiError(409, "This trip was changed in another tab or device. Reload to get the newer version.");
  throw new ApiError(404, "That trip doesn't exist.");
});
export const DELETE = route<P>(async (_r, { id }) => {
  const u = await requireUser();
  await query("DELETE FROM trips WHERE id = $1 AND user_id = $2", [z.uuid().parse(id), u.id]);
  return { ok: true };
});
/** Asks JaskAi for a changed plan. Returns it for the customer to accept; nothing is saved here. */
export const POST = route<P>(async (req, { id }) => {
  const u = await requireUser();
  const i = await body(req, tripAsk);
  const [t] = await query<Trip>(`${TRIP} WHERE id = $1 AND user_id = $2`, [z.uuid().parse(id), u.id]);
  if (!t) throw new ApiError(404, "That trip doesn't exist.");
  return reviseTrip(u, { ...t, days: i.days }, i.request);
});
