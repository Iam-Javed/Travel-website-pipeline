import type { Metadata } from "next";
import { VerifyForm } from "@/components/small-actions";
export const metadata: Metadata = { title: "Confirm your email", robots: { index: false }, referrer: "no-referrer" };
export default function Page() { return <div className="wrap section"><div className="narrow stack"><h1>Confirm your email</h1><VerifyForm /></div></div>; }
