import type { Metadata } from "next";
import { EnquiryForm } from "@/components/enquiry-form";
import { currentUser } from "@/lib/auth";
import { query } from "@/lib/db";

export const metadata: Metadata = { title: "Send an enquiry" };
export default async function Page() {
  const user = await currentUser();
  const places = await query<{ value: string; label: string }>("SELECT slug AS value, name AS label FROM destinations ORDER BY name");
  return (
    <div className="wrap section"><div className="narrow stack">
      <h1>Send an enquiry</h1>
      <p>Tell us roughly what you want. Nothing is booked or charged.</p>
      <EnquiryForm user={user && { name: user.name, email: user.email }} places={places} />
    </div></div>
  );
}
