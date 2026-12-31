import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };
export default async function Page() {
  if (await currentUser()) redirect("/account");
  return (
    <div className="wrap section"><div className="narrow stack">
      <h1>Sign in</h1>
      <AuthForm kind="login" />
      <p>New here? <Link href="/register">Create an account</Link></p>
      <p><Link href="/forgot">Forgot your password?</Link></p>
    </div></div>
  );
}
