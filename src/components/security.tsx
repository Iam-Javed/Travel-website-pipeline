"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiForm, Field } from "./api-form";

const Code = () => <Field label="6-digit code" name="code" inputMode="numeric" autoComplete="one-time-code" hint="From your authenticator app. A recovery code works too." />;

export function SetupSecondStep() {
  const [made, setMade] = useState<{ secret: string; qr: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const router = useRouter();
  if (codes) return (
    <div className="stack">
      <h2>Save these recovery codes</h2>
      <p>Each works once if you lose your phone. They won&apos;t be shown again.</p>
      <ul className="codes">{codes.map((c) => <li key={c}>{c}</li>)}</ul>
      <button className="button" onClick={() => { let back = "/account"; try { if (sessionStorage.getItem("lt-owner")) back = "/owner"; } catch {} router.push(back); router.refresh(); }}>I&apos;ve saved them</button>
    </div>
  );
  if (!made) return (
    <ApiForm action="/api/v1/security/setup" submit="Set up" busy="Preparing" onDone={(d) => setMade(d as { secret: string; qr: string })}>
      <Field label="Your password" name="password" type="password" autoComplete="current-password" />
    </ApiForm>
  );
  return (
    <div className="stack">
      <p>Scan this with an authenticator app, such as Google Authenticator, then enter the code it shows.</p>
      <div className="qr" role="img" aria-label="QR code for your authenticator app" dangerouslySetInnerHTML={{ __html: made.qr }} />
      <p className="small">Can&apos;t scan? Enter this key by hand: <code>{made.secret.replace(/(.{4})/g, "$1 ").trim()}</code></p>
      <ApiForm action="/api/v1/security/verify" submit="Turn on" busy="Checking" onDone={(d) => setCodes((d as { codes: string[] }).codes)}><Code /></ApiForm>
    </div>
  );
}
export const EnterSecondStep = ({ goTo }: { goTo: string }) => <ApiForm action="/api/v1/security/verify" submit="Continue" busy="Checking" goTo={goTo}><Code /></ApiForm>;

export function ClaimOwner({ signedIn, mfa }: { signedIn: boolean; mfa: boolean }) {
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => {
    // Kept for this tab only, so the steps in between don't lose it. Cleared from the address bar.
    let t = location.hash.slice(1);
    try { if (t) sessionStorage.setItem("lt-owner", t); else t = sessionStorage.getItem("lt-owner") ?? ""; } catch {}
    if (location.hash) history.replaceState(history.state, "", "/owner");
    setToken(t);
  }, []);
  if (token === null) return null;
  if (!token) return <p className="notice">Open the link from your email to continue.</p>;
  if (!signedIn) return <div className="stack"><p>First, create an account or sign in with the email address this link was sent to. Then open the link again, in this tab.</p><Link className="button" href="/register">Create an account</Link> <Link className="button plain" href="/login">Sign in</Link></div>;
  if (!mfa) return <div className="stack"><p>Next, set up two-step sign-in. The owner&apos;s account always needs it.</p><Link className="button" href="/security">Set up two-step sign-in</Link></div>;
  return (
    <ApiForm action="/api/v1/owner" submit="Become the owner" busy="Checking" goTo="/admin" onDone={() => { try { sessionStorage.removeItem("lt-owner"); } catch {} }}>
      <input type="hidden" name="token" value={token} /><p>Everything is ready. This works once.</p>
    </ApiForm>
  );
}
