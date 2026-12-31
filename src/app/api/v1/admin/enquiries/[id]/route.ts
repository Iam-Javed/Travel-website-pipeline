import { z } from "zod";
import { ApiError, audit, body, requirePermission, route } from "@/lib/api";
import { query } from "@/lib/db";
import { ENQUIRY_STATUSES } from "@/lib/schemas";
export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const admin = await requirePermission("enquiries");
  const { status } = await body(req, z.object({ status: z.enum(ENQUIRY_STATUSES) }));
  const [e] = await query<{ ref: string }>("UPDATE enquiries SET status = $1 WHERE id = $2 RETURNING ref", [status, z.uuid().parse(id)]);
  if (!e) throw new ApiError(404, "That enquiry doesn't exist.");
  await audit(admin, "enquiry.status", e.ref, { status });
  return { status };
});
