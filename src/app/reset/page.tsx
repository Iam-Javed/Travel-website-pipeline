import type { Metadata } from "next";
import { ResetForm } from "@/components/small-actions";
export const metadata: Metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" };
export default function Page() { return <div className="wrap section"><div className="narrow stack"><h1>Choose a new password</h1><ResetForm /></div></div>; }
