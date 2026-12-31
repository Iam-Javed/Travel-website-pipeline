import Image from "next/image";
import Link from "next/link";
import { Pending } from "./pending";
import type { Package } from "@/lib/catalog";
import { inr } from "@/lib/format";

export function PackCard({ p }: { p: Package }) {
  return (
    <Link href={`/packages/${p.slug}`} className="pack"><Pending />
      {p.photo && <Image src={p.photo} alt="" fill sizes="(max-width: 640px) 100vw, 60vw" />}
      <div>
        <h3>{p.title}</h3>
        <p>{p.days} days, {p.nights} nights. From {inr(p.price_inr)}</p>
      </div>
    </Link>
  );
}
