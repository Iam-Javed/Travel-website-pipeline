"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "./icon";
import { useState } from "react";

export function SaveButton({ slug, saved: initial, signedIn }: { slug: string; saved: boolean; signedIn: boolean }) {
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState(false);
  const router = useRouter();
  if (!signedIn) return <Link className="button plain" href="/login">Sign in to save</Link>;
  return (
    <div>
      <button className="button plain" aria-pressed={saved} onClick={async () => {
        const next = !saved;
        setSaved(next); setError(false);
        const ok = await fetch(`/api/v1/saved/${slug}`, { method: next ? "PUT" : "DELETE" }).then((r) => r.ok, () => false);
        if (!ok) { setSaved(!next); setError(true); } else { navigator.vibrate?.(8); router.refresh(); }
      }}><span key={String(saved)} className={saved ? "heart on" : "heart"}><Icon name="heart" fill={saved} /></span>{saved ? "Saved. Remove" : "Save this place"}</button>
      {error && <p className="field-error" role="alert">That didn&apos;t save. Try again.</p>}
    </div>
  );
}
