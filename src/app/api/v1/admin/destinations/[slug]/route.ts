import { revalidateTag } from "next/cache";
import { ApiError, audit, body, requirePermission, route } from "@/lib/api";
import { query } from "@/lib/db";
import { destinationInput } from "@/lib/schemas";
export const PUT = route<{ slug: string }>(async (req, { slug }) => {
  const admin = await requirePermission("destinations");
  const d = await body(req, destinationInput);
  const [row] = await query(
    `UPDATE destinations SET summary=$1, best_months=$2, budget_low=$3, budget_high=$4, getting_there=$5, getting_around=$6, note=$7
     WHERE slug=$8 RETURNING 1 AS ok`,
    [d.summary, d.bestMonths, d.budgetLow, d.budgetHigh, d.gettingThere, d.gettingAround, d.note || null, slug]);
  if (!row) throw new ApiError(404, "That destination doesn't exist.");
  revalidateTag("catalog", { expire: 0 });
  await audit(admin, "destination.update", slug, { low: d.budgetLow, high: d.budgetHigh });
  return { ok: true };
});
