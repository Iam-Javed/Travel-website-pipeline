import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Create an account" };
export default async function Page() {
  if (await currentUser()) redirect("/account");
  return (
    <div className="wrap section"><div className="narrow stack">
      <h1>Create an account</h1>
      <AuthForm kind="register" />
      <p>Already have one? <Link href="/login">Sign in</Link></p>
    </div></div>
  );
}
