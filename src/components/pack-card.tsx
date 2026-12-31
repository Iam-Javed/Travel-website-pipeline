import Image from "next/image";
import Link from "next/link";
import { Pending } from "./pending";
import type { Package } from "@/lib/catalog";
import { inr } from "@/lib/format";

export function PackCard({ p, as: H = "h3" }: { p: Package; as?: "h2" | "h3" }) {
  return (
    <Link href={`/packages/${p.slug}`} className="pack"><Pending />
      {p.photo && <Image src={p.photo} alt="" fill sizes="(max-width: 640px) 100vw, 60vw" />}
      <div>
        <H>{p.title}</H>
        <p>{p.days} days, {p.nights} nights. From {inr(p.price_inr)}</p>
      </div>
    </Link>
  );
}
