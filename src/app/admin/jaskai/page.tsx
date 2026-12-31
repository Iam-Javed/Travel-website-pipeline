import { ApiForm, Field } from "@/components/api-form";
import { staffOnly } from "@/lib/admin";
import { query } from "@/lib/db";
import { connected, getConfig } from "@/lib/jaskai";
import { LANGUAGES, TOOLS } from "@/lib/schemas";

type Call = { id: string; at: string; who: string | null; page: string; tools: string[]; outcome: string; error: string | null; ms: number; question: string | null; answer: string | null };
const OUTCOME: Record<string, string> = { answered: "Answered", search_only: "Site search only", failed: "Failed" };
export default async function Page() {
  await staffOnly("jaskai");
  const c = await getConfig();
  const [s] = await query<{ n: number; failed: number; median: number | null; slow: number | null }>(
    `SELECT count(*)::int AS n, count(*) FILTER (WHERE outcome = 'failed')::int AS failed,
       (percentile_cont(0.5) WITHIN GROUP (ORDER BY ms) FILTER (WHERE outcome = 'answered'))::int AS median, (percentile_cont(0.95) WITHIN GROUP (ORDER BY ms) FILTER (WHERE outcome = 'answered'))::int AS slow
     FROM jaskai_calls WHERE created_at > now() - interval '7 days'`);
  const calls = await query<Call>(
    `SELECT j.id::text, to_char(j.created_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon, HH24:MI') AS at, u.email AS who, j.page, j.tools, j.outcome, j.error, j.ms, j.question, j.answer
     FROM jaskai_calls j LEFT JOIN users u ON u.id = j.user_id ORDER BY j.id DESC LIMIT 50`);
  const Tick = ({ name, on, children }: { name: string; on: boolean; children: string }) => <label className="tick"><input type="checkbox" name={name} defaultChecked={on} />{children}</label>;
  return (
    <div style={{ display: "grid", gap: "var(--s6)" }}>
      {!connected() && <p className="notice bad">JaskAi isn&apos;t connected: JASKAI_TOKEN is missing on the server. Greetings and site search work, AI answers don&apos;t.</p>}
      <section className="stack"><h2>Last 7 days</h2>
        <p>{s.n} questions, {s.failed} failed. {s.median ? `Half were answered within ${(s.median / 1000).toFixed(1)} s, and 95% within ${(s.slow! / 1000).toFixed(1)} s.` : "No AI answers yet, so there is no speed to show."}</p></section>
      <section className="stack" style={{ maxWidth: 640 }}><h2>Settings</h2>
        <ApiForm action="/api/v1/admin/jaskai" method="PUT" submit="Save settings" busy="Saving" saved="Saved. New visits use these settings now.">
          <fieldset><legend className="label">Switches</legend><Tick name="enabled" on={c.enabled}>JaskAi is on</Tick><Tick name="voice" on={c.voice}>JaskAi may speak</Tick><Tick name="autoGreet" on={c.autoGreet}>Greet customers after sign-in</Tick></fieldset>
          <Field label="Welcome message, in English" name="welcome" area defaultValue={c.welcome} />
          <div className="two">
            <Field label="Speaking speed" name="rate" type="number" min={0.7} max={1.4} step={0.1} defaultValue={c.rate} hint="1 is normal." />
            <Field label="Model" name="model" defaultValue={c.model} options={[{ value: "jask-swift-4", label: "Swift, faster" }, { value: "jask-prime-4", label: "Prime, more thorough" }]} />
            <Field label="Questions per customer a day" name="dailyLimit" type="number" min={1} max={500} defaultValue={c.dailyLimit} />
            <Field label="Keep conversations for (days)" name="retentionDays" type="number" min={0} max={90} defaultValue={c.retentionDays} hint="0 keeps none, and erases what was kept." />
          </div>
          <fieldset><legend className="label">Languages</legend>{Object.entries(LANGUAGES).map(([k, v]) => k === "en-IN" ? <p key={k}>English is always on.</p> : <Tick key={k} name={`lang-${k}`} on={c.languages.includes(k as keyof typeof LANGUAGES)}>{v}</Tick>)}</fieldset>
          <fieldset><legend className="label">What JaskAi may read. It can never change anything.</legend>{Object.entries(TOOLS).map(([k, v]) => <Tick key={k} name={`tool-${k}`} on={c.tools.includes(k as keyof typeof TOOLS)}>{v}</Tick>)}</fieldset>
        </ApiForm></section>
      <section className="stack"><h2>Recent questions</h2>
        {calls.length ? <div className="scroll"><table><thead><tr><th>When</th><th>Customer</th><th>On page</th><th>Read</th><th>Result</th><th>Time</th></tr></thead>
          <tbody>{calls.map((x) => <tr key={x.id}><td>{x.at}</td><td>{x.who}</td><td>{x.page}</td><td>{x.tools.join(", ")}</td><td>{OUTCOME[x.outcome]}{x.error && <><br /><span className="small muted">{x.error}</span></>}{x.question && <details><summary>Conversation</summary><p>{x.question}</p><p className="muted">{x.answer}</p></details>}</td><td>{(x.ms / 1000).toFixed(1)} s</td></tr>)}</tbody></table></div> : <p>Nobody has asked anything yet.</p>}
      </section>
    </div>
  );
}
