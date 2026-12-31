import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ApiForm, Field } from "@/components/api-form";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Create an account" };
export default async function Page() {
  if (await currentUser()) redirect("/account");
  return (
    <div className="wrap section"><div className="narrow stack">
      <h1>Create an account</h1>
      <ApiForm action="/api/v1/auth/register" submit="Create an account" busy="Creating your account" goTo="/account"><Field label="Name" name="name" autoComplete="name" /><Field label="Email" name="email" type="email" autoComplete="email" /><Field label="Password" name="password" type="password" autoComplete="new-password" hint="At least 10 characters." /></ApiForm>
      <p>Already have one? <Link href="/login">Sign in</Link></p>
    </div></div>
  );
}
