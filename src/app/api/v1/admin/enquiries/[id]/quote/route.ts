import { z } from "zod";
import { ApiError, audit, body, requirePermission, route } from "@/lib/api";
import { query } from "@/lib/db";
import { inr } from "@/lib/format";
import { sendLater, site } from "@/lib/mail";
import { quoteInput } from "@/lib/schemas";
export const PUT = route<{ id: string }>(async (req, { id }) => {
  const admin = await requirePermission("enquiries");
  const q = await body(req, quoteInput);
  if (q.validUntil < new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10)) throw new ApiError(422, "Check the highlighted fields.", { validUntil: "Pick today or later." });
  const [e] = await query<{ ref: string; email: string; name: string; user_id: string | null }>("SELECT ref, email, name, user_id FROM enquiries WHERE id = $1", [z.uuid().parse(id)]);
  if (!e) throw new ApiError(404, "That enquiry doesn't exist.");
  // An accepted quote is an agreement, so it can't be rewritten afterwards.
  const [ok] = await query(
    `INSERT INTO quotes(enquiry_id, total_inr, details, valid_until) VALUES ($1, $2, $3, $4)
     ON CONFLICT (enquiry_id) DO UPDATE SET total_inr = excluded.total_inr, details = excluded.details, valid_until = excluded.valid_until, status = 'sent', sent_at = now(), answered_at = NULL
     WHERE quotes.status <> 'accepted' RETURNING 1 AS ok`, [id, q.total, q.details, q.validUntil]);
  if (!ok) throw new ApiError(409, "The customer already accepted this quote, so it can't be changed.");
  await query("UPDATE enquiries SET status = 'quoted' WHERE id = $1", [id]);
  await audit(admin, "quote.send", e.ref, { total: q.total });
  sendLater(e.email, `Your quote for ${e.ref}`, `Hi ${e.name},\n\nTotal: ${inr(q.total)}, valid until ${q.validUntil}.\n\n${q.details}\n\n${e.user_id ? `Accept or decline it here: ${site()}/account/enquiries/${e.ref}` : "Reply to this email to accept it or ask a question."}\n\nNothing is booked until we confirm it with you.`);
  return { ok: true };
});
