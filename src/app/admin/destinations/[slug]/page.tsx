import { notFound } from "next/navigation";
import { ApiForm, Field } from "@/components/api-form";
import { staffOnly } from "@/lib/admin";
import type { Destination } from "@/lib/catalog";
import { query } from "@/lib/db";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  await staffOnly("destinations");
  const [d] = await query<Destination>("SELECT * FROM destinations WHERE slug = $1", [(await params).slug]);
  if (!d) notFound();
  return (
    <div style={{ maxWidth: 640 }} className="stack">
      <h2>{d.name}</h2>
      <ApiForm action={`/api/v1/admin/destinations/${d.slug}`} method="PUT" submit="Save destination" busy="Saving" goTo="/admin/destinations">
        <Field label="Summary" name="summary" area defaultValue={d.summary} />
        <Field label="Good months, as numbers" name="bestMonths" defaultValue={d.best_months.join(", ")} hint="1 is January." />
        <div className="two"><Field label="Daily cost from (₹)" name="budgetLow" type="number" defaultValue={d.budget_low} /><Field label="Daily cost to (₹)" name="budgetHigh" type="number" defaultValue={d.budget_high} /></div>
        <Field label="Getting there" name="gettingThere" area defaultValue={d.getting_there} />
        <Field label="Getting around" name="gettingAround" area defaultValue={d.getting_around} />
        <Field label="Before you go (optional)" name="note" area defaultValue={d.note ?? ""} />
      </ApiForm>
    </div>
  );
}
