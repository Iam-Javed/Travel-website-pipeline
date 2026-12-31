import { ApiForm, Field } from "@/components/api-form";
import { ownerOnly } from "@/lib/admin";
import { PERMISSIONS } from "@/lib/auth";
import { query } from "@/lib/db";
import { cap } from "@/lib/format";

export default async function Page() {
  await ownerOnly();
  const rows = await query<{ id: string; name: string; email: string; role: string; permissions: string[]; mfa_on: boolean }>(
    "SELECT id, name, email, role, permissions, mfa_on FROM users WHERE role <> 'customer' ORDER BY role DESC, name");
  return (
    <div className="stack">
      <div className="scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Can manage</th><th>Two-step sign-in</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id}><td>{r.name}</td><td>{r.email}</td><td>{r.role === "super_admin" ? "Everything (owner)" : r.permissions.map(cap).join(", ")}</td><td>{r.mfa_on ? "On" : "Not set up, so no access yet"}</td></tr>)}</tbody></table></div>
      <h2>Give or change access</h2>
      <p className="muted" style={{ maxWidth: 620 }}>The person needs an account first. This replaces what they had. To remove an administrator, leave every box empty.</p>
      <div className="narrow"><ApiForm action="/api/v1/admin/team" method="PUT" submit="Save access" busy="Saving" goTo="/admin/team">
        <Field label="Their email" name="email" type="email" autoComplete="off" />
        <fieldset><legend className="label">Can manage</legend>{PERMISSIONS.map((p) => <label className="tick" key={p}><input type="checkbox" name={`perm-${p}`} />{cap(p)}</label>)}</fieldset>
        <Field label="Your authenticator code" name="code" inputMode="numeric" autoComplete="one-time-code" hint="A new code, not the one you signed in with." />
      </ApiForm></div>
    </div>
  );
}
