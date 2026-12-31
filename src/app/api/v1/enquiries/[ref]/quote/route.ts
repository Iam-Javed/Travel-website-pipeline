import { z } from "zod";
import { ApiError, body, requireUser, route } from "@/lib/api";
import { query } from "@/lib/db";
import { site, tellOwner } from "@/lib/mail";
/** The customer's answer. It counts once, and only while the quote is valid. */
export const PUT = route<{ ref: string }>(async (req, { ref }) => {
  const u = await requireUser();
  const { answer } = await body(req, z.object({ answer: z.enum(["accepted", "declined"]) }));
  const [q] = await query(
    `UPDATE quotes q SET status = $1, answered_at = now() FROM enquiries e
     WHERE e.id = q.enquiry_id AND e.ref = $2 AND e.user_id = $3 AND q.status = 'sent' AND q.valid_until >= (now() AT TIME ZONE 'Asia/Kolkata')::date RETURNING 1 AS ok`, [answer, ref, u.id]);
  if (!q) throw new ApiError(409, "This quote can't be answered any more. It may have expired or changed; reload the page.");
  tellOwner(`Quote ${answer}: ${ref}`, `The customer ${answer} the quote. See ${site()}/admin/enquiries`);
  return { answer };
});
