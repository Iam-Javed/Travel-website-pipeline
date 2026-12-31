import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ApiForm, Field } from "@/components/api-form";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };
export default async function Page() {
  if (await currentUser()) redirect("/account");
  return (
    <div className="wrap section"><div className="narrow stack">
      <h1>Sign in</h1>
      <ApiForm action="/api/v1/auth/login" submit="Sign in" busy="Signing in" goTo="/account"><Field label="Email" name="email" type="email" autoComplete="email" /><Field label="Password" name="password" type="password" autoComplete="current-password" /></ApiForm>
      <p>New here? <Link href="/register">Create an account</Link></p>
    </div></div>
  );
}
