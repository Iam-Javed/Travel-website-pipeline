import type { Metadata } from "next";
import { connection } from "next/server";
import { ApiForm, Field } from "@/components/api-form";
import { mailOn } from "@/lib/mail";
export const metadata: Metadata = { title: "Forgot your password" };
export default async function Page() {
  await connection();
  return <div className="wrap section"><div className="narrow stack"><h1>Forgot your password</h1>
    {mailOn() ? <ApiForm action="/api/v1/auth/forgot" submit="Email me a link" busy="Sending" saved="If that email has an account, a link is on its way. It works for an hour."><Field label="Email" name="email" type="email" autoComplete="email" /></ApiForm>
      : <p className="notice">Password reset by email isn&apos;t set up on this site yet.</p>}</div></div>;
}
