import type { Metadata } from "next";
import { connection } from "next/server";
import { PackCard } from "@/components/pack-card";
import { listPackages } from "@/lib/catalog";

export const metadata: Metadata = { title: "Packages" };
export default async function Page() {
  await connection();
  const packs = await listPackages();
  return (
    <div className="wrap section">
      <div className="head"><h1>Packages</h1><p className="muted">Starting prices. Your written quote has the final figure.</p></div>
      {packs.length ? <div className="packs flat">{packs.map((p) => <PackCard key={p.id} p={p} as="h2" />)}</div> : <p className="notice">No packages are on sale right now.</p>}
    </div>
  );
}
