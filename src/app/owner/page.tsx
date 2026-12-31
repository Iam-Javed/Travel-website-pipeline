import type { Metadata } from "next";
import { ClaimOwner } from "@/components/security";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Platform owner", robots: { index: false }, referrer: "no-referrer" };
export default async function Page() {
  const u = await currentUser();
  return <div className="wrap section"><div className="narrow stack"><h1>Platform owner</h1><ClaimOwner signedIn={!!u} mfa={!!u?.mfa} /></div></div>;
}
