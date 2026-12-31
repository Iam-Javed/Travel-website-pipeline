"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ApiForm, Field } from "./api-form";

type P = { url: string; method?: string; data?: object; children: ReactNode; busy: string; done?: string; ask?: string; plain?: boolean };
/** One button, one request. Follows the answer's `next`, or refreshes the page. */
export function ActionButton({ url, method = "POST", data, children, busy, done, ask, plain }: P) {
  const router = useRouter();
  const [s, setS] = useState<{ on?: boolean; text?: string; bad?: boolean }>({});
  return (
    <span className="actions">
      <button className={`button${plain ? " plain" : ""}`} disabled={s.on} onClick={async () => {
        if (ask && !confirm(ask)) return;
        setS({ on: true });
        try {
          const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: data ? JSON.stringify(data) : undefined });
          const j = await r.json();
          if (!r.ok) return setS({ bad: true, text: j.error.message });
          setS({ text: done });
          if (j.data.next) router.push(j.data.next); else router.refresh();
        } catch { setS({ bad: true, text: "We couldn't reach the server. Try again." }); }
      }}>{s.on ? busy : children}</button>
      {s.text && <span role={s.bad ? "alert" : "status"} className={s.bad ? "field-error" : "muted"}>{s.text}</span>}
    </span>
  );
}

/** Reads the token after the # once, then clears it from the address bar. */
function useToken() {
  const [t, setT] = useState<string | null>(null);
  useEffect(() => { const h = location.hash.slice(1); setT((old) => old ?? h); if (h) history.replaceState(history.state, "", location.pathname); }, []);
  return t;
}
export function ResetForm() {
  const token = useToken();
  if (token === null) return null;
  if (!token) return <p className="notice">Open the link from your email to continue.</p>;
  return <ApiForm action="/api/v1/auth/reset" submit="Save new password" busy="Saving" goTo="/login"><input type="hidden" name="token" value={token} /><Field label="New password" name="password" type="password" autoComplete="new-password" hint="At least 10 characters. Every device will be signed out." /></ApiForm>;
}
export function VerifyForm() {
  const token = useToken();
  if (token === null) return null;
  if (!token) return <p className="notice">Open the link from your email to continue.</p>;
  // A button, because mail scanners open links by themselves and would use it up.
  return <ApiForm action="/api/v1/auth/verify" submit="Confirm my email" busy="Confirming" goTo="/account"><input type="hidden" name="token" value={token} /></ApiForm>;
}
export function Download() {
  const [bad, setBad] = useState(false);
  return <span className="actions"><button className="button plain" onClick={async () => {
    try {
      const r = await fetch("/api/v1/me"); if (!r.ok) throw 0;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify((await r.json()).data, null, 2)], { type: "application/json" }));
      a.download = "lets-travel-my-data.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); setBad(false);
    } catch { setBad(true); }
  }}>Download my data</button>{bad && <span role="alert" className="field-error">That didn&apos;t work. Try again.</span>}</span>;
}

const KEY = "lt-recent";
/** Recent searches stay on this device only. */
export function RecentSearches({ now }: { now?: { label: string; href: string } }) {
  const [list, setList] = useState<{ label: string; href: string }[]>([]);
  useEffect(() => {
    try {
      let old: { label: string; href: string }[] = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (now) { old = [now, ...old.filter((x) => x.label !== now.label)].slice(0, 5); localStorage.setItem(KEY, JSON.stringify(old)); }
      else setList(old.filter((x) => typeof x.label === "string" && x.href.startsWith("/destinations?")));
    } catch {}
  }, [now?.label, now?.href]); // eslint-disable-line react-hooks/exhaustive-deps
  if (now || !list.length) return null;
  return (
    <div className="actions hint"><span>Recent:</span>{list.map((x) => <a key={x.label} href={x.href}>{x.label}</a>)}
      <button className="link-button" onClick={() => { try { localStorage.removeItem(KEY); } catch {} setList([]); }}>Clear</button></div>
  );
}
