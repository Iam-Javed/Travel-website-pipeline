import { notFound } from "next/navigation";
import { ApiForm, Field } from "@/components/api-form";
import { staffOnly } from "@/lib/admin";
import { listPackages } from "@/lib/catalog";
import { query } from "@/lib/db";
import { cap } from "@/lib/format";
import { CATEGORIES } from "@/lib/schemas";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await staffOnly("packages");
  const { id } = await params;
  const p = id === "new" ? null : (await listPackages({ drafts: true })).find((x) => x.id === id);
  if (p === undefined) notFound();
  const places = await query<{ value: string; label: string }>("SELECT slug AS value, name AS label FROM destinations ORDER BY name");
  return (
    <div style={{ maxWidth: 640 }} className="stack">
      <h2>{p ? p.title : "New package"}</h2>
      <ApiForm action={`/api/v1/admin/packages/${id}`} method="PUT" submit="Save package" busy="Saving" goTo="/admin/packages">
        <Field label="Title" name="title" defaultValue={p?.title} />
        <Field label="Web address" name="slug" defaultValue={p?.slug} hint="The last part of the link, like goa-long-weekend." />
        <div className="two">
          <Field label="Destination" name="destinationSlug" defaultValue={p?.destination_slug} options={places} />
          <Field label="Category" name="category" defaultValue={p?.category} options={CATEGORIES.map((c) => ({ value: c, label: cap(c) }))} />
          <Field label="Days" name="days" type="number" min={1} defaultValue={p?.days} />
          <Field label="Nights" name="nights" type="number" min={0} defaultValue={p?.nights} />
          <Field label="Starting price (₹)" name="priceInr" type="number" min={1} defaultValue={p?.price_inr} />
          <Field label="Status" name="status" defaultValue={p?.status ?? "draft"} options={[{ value: "draft", label: "Draft, hidden from customers" }, { value: "published", label: "Published" }]} />
        </div>
        <Field label="Summary" name="summary" area defaultValue={p?.summary} />
        <Field label="Day by day, one day per line" name="itinerary" area defaultValue={p?.itinerary.join("\n")} />
        <Field label="Included, one per line" name="inclusions" area defaultValue={p?.inclusions.join("\n")} />
        <Field label="Not included, one per line" name="exclusions" area defaultValue={p?.exclusions.join("\n")} />
      </ApiForm>
    </div>
  );
}
