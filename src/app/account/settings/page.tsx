import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ApiForm, Field } from "@/components/api-form";
import { ActionButton, Download } from "@/components/small-actions";
import { currentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { cap } from "@/lib/format";
import { mailOn } from "@/lib/mail";

export const metadata: Metadata = { title: "Account settings" };
export default async function Page() {
  const u = await currentUser();
  if (!u) redirect("/login");
  if (u.mfa_on && !u.mfa) redirect("/security");
  const [[me], people] = await Promise.all([
    query<{ verified: boolean }>("SELECT email_verified_at IS NOT NULL AS verified FROM users WHERE id = $1", [u.id]),
    query<{ id: string; name: string; age_group: string; needs: string }>("SELECT id, name, age_group, needs FROM travellers WHERE user_id = $1 ORDER BY name", [u.id]),
  ]);
  return (
    <div className="wrap section"><div className="steps" style={{ maxWidth: 620, gap: "var(--s6)" }}>
      <h1>Account settings</h1>
      <section className="stack"><h2>You</h2>
        <p>{u.email}: {me.verified ? "confirmed" : "not confirmed yet"}</p>
        {!me.verified && mailOn() && <ActionButton url="/api/v1/auth/verify" method="PUT" busy="Sending" done="Sent. Check your inbox." plain>Send a confirmation email</ActionButton>}
        <ApiForm action="/api/v1/me" method="PUT" submit="Save name" busy="Saving" saved="Saved."><Field label="Name" name="name" defaultValue={u.name} autoComplete="name" /></ApiForm>
      </section>
      <section className="stack"><h2>People you travel with</h2>
        {people.map((t) => <div className="actions" key={t.id}><span style={{ marginRight: "auto" }}><strong>{t.name}</strong>, {t.age_group}{t.needs && `. ${t.needs}`}</span><ActionButton url={`/api/v1/me/travellers/${t.id}`} method="DELETE" busy="Removing" ask={`Remove ${t.name}?`} plain>Remove</ActionButton></div>)}
        <ApiForm key={people.length} action="/api/v1/me/travellers" submit="Add person" busy="Adding" goTo="/account/settings">
          <div className="two"><Field label="Name" name="name" autoComplete="off" /><Field label="Age group" name="ageGroup" options={["adult", "child", "senior"].map((v) => ({ value: v, label: cap(v) }))} /></div>
          <Field label="Food or other needs (optional)" name="needs" hint="Don't put passport or ID numbers here." />
        </ApiForm>
      </section>
      <section className="stack"><h2>Security</h2>
        <p><Link href="/security">Two-step sign-in is {u.mfa_on ? "on" : "off"}</Link></p>
        <ApiForm action="/api/v1/me/password" method="PUT" submit="Change password" busy="Changing" saved="Changed. Your other devices are signed out."><Field label="Current password" name="password" type="password" autoComplete="current-password" /><Field label="New password" name="next" type="password" autoComplete="new-password" hint="At least 10 characters." /></ApiForm>
      </section>
      <section className="stack"><h2>Your data</h2>
        <Download />
        {u.role === "customer" && <details><summary>Delete my account</summary><div className="stack" style={{ marginTop: 14 }}><p>This erases your account, trips, saved places, enquiries and quotes. It can&apos;t be undone.</p>
          <ApiForm action="/api/v1/me" method="DELETE" submit="Delete everything" busy="Deleting" goTo="/"><Field label="Your password" name="password" type="password" autoComplete="current-password" /></ApiForm></div></details>}
      </section>
    </div></div>
  );
}
