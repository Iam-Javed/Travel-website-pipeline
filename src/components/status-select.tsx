"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cap } from "@/lib/format";
import { ENQUIRY_STATUSES } from "@/lib/schemas";

export function StatusSelect({ id, status, label }: { id: string; status: string; label: string }) {
  const [value, setValue] = useState(status);
  const [note, setNote] = useState("");
  const router = useRouter();
  return (
    <>
      <select aria-label={label} value={value} onChange={async (e) => {
        const before = value, next = e.target.value;
        setValue(next); setNote("");
        const ok = await fetch(`/api/v1/admin/enquiries/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }) }).then((r) => r.ok, () => false);
        if (!ok) setValue(before); else router.refresh();
        setNote(ok ? "Saved" : "Not saved. Try again.");
      }}>{ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{cap(s)}</option>)}</select>
      <span role="status" className="small muted">{note}</span>
    </>
  );
}
