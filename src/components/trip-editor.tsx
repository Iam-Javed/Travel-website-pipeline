"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { inr, plural } from "@/lib/format";
import { Rolling } from "./rolling";
import type { TripDay } from "@/lib/schemas";
import type { Trip } from "@/lib/trips";

type Props = { trip: Trip; low: number; high: number; place: string | null; jaskai: boolean };
const send = async (url: string, method: string, data?: unknown) => {
  try {
    const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: data === undefined ? undefined : JSON.stringify(data) });
    const j = await r.json();
    return r.ok ? { data: j.data } : { error: j.error.fields ? Object.values(j.error.fields)[0] as string : j.error.message as string };
  } catch { return { error: "We couldn't reach the server. Your changes are still on this page." }; }
};
const dayName = (start: string | null, i: number) =>
  start ? new Date(Date.parse(start) + i * 864e5).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }) : "";

export function TripEditor({ trip, low, high, place, jaskai }: Props) {
  const router = useRouter();
  const [t, setT] = useState(trip);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState<{ bad?: boolean; text: string } | null>(null);
  const [ask, setAsk] = useState("");
  const [offer, setOffer] = useState<{ days: TripDay[]; summary: string } | null>(null);
  const change = (p: Partial<Trip>) => { setT((o) => ({ ...o, ...p })); setDirty(true); setNote(null); };
  const setDays = (f: (d: TripDay[]) => TripDay[]) => change({ days: f(t.days) });
  const day = (i: number, f: (d: TripDay) => TripDay) => setDays((ds) => ds.map((d, n) => (n === i ? f(d) : d)));

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  const own = useMemo(() => t.days.reduce((s, d) => s + d.items.reduce((a, x) => a + x.cost, 0), 0), [t.days]);
  const n = t.days.length * t.travellers;
  const from = low * n + own, to = high * n + own;

  const save = async () => {
    setBusy("save");
    const clean = t.days.map((d) => ({ items: d.items.filter((x) => x.text.trim()) }));
    const r = await send(`/api/v1/trips/${t.id}`, "PUT", { title: t.title, startDate: t.start_date || null, travellers: t.travellers, budget: t.budget_inr, days: clean, notes: t.notes, version: t.version });
    setBusy("");
    if (r.error) return setNote({ bad: true, text: r.error });
    setT((o) => ({ ...o, days: clean, version: r.data.version })); setDirty(false); setNote({ text: "Saved." }); router.refresh();
  };
  const remove = async () => {
    if (!confirm("Delete this trip? This can't be undone.")) return;
    const r = await send(`/api/v1/trips/${t.id}`, "DELETE");
    if (r.error) return setNote({ bad: true, text: r.error });
    setDirty(false); router.push("/trips"); router.refresh();
  };
  const revise = async () => {
    setBusy("ask"); setNote(null);
    const r = await send(`/api/v1/trips/${t.id}`, "POST", { request: ask, days: t.days.map((d) => ({ items: d.items.filter((x) => x.text.trim()) })) });
    setBusy("");
    if (r.error) setNote({ bad: true, text: r.error }); else setOffer(r.data);
  };

  return (
    <div className="steps">
      <div><label htmlFor="t-title">Trip name</label><input id="t-title" value={t.title} maxLength={120} onChange={(e) => change({ title: e.target.value })} /></div>
      <div className="two">
        <div><label htmlFor="t-start">Start date</label><input id="t-start" type="date" value={t.start_date ?? ""} onChange={(e) => change({ start_date: e.target.value || null })} /></div>
        <div><label htmlFor="t-people">Travellers</label><input id="t-people" type="number" min={1} max={50} value={t.travellers || ""} onChange={(e) => change({ travellers: Math.min(50, Math.max(0, Math.floor(Number(e.target.value)))) })} /></div>
        <div><label htmlFor="t-budget">Total budget (₹)</label><input id="t-budget" type="number" min={1} value={t.budget_inr ?? ""} onChange={(e) => change({ budget_inr: Math.floor(Number(e.target.value)) || null })} /></div>
      </div>
      {t.notes && <p className="notice">{t.notes}</p>}

      <section className="panel stack" aria-live="polite">
        <h2>What it might cost</h2>
        <p className="sum"><Rolling value={from} />{from !== to && <> to <Rolling value={to} /></>}</p>
        <p className="small muted">{place ? `Our estimate for staying, eating and getting around ${place}: ${plural(t.days.length, "day")}, ${t.travellers === 1 ? "1 person" : `${t.travellers} people`}` : "Only the costs you added"}{place && own ? `, plus ${inr(own)} you added` : ""}. The journey there isn&apos;t included, and this isn&apos;t a quote.</p>
        {t.budget_inr && <p><strong>{t.budget_inr >= to ? `Within your ${inr(t.budget_inr)}, with about ${inr(t.budget_inr - to)} to spare.` : t.budget_inr >= from ? `Your ${inr(t.budget_inr)} covers the lower estimate only.` : `About ${inr(from - t.budget_inr)} over your ${inr(t.budget_inr)}.`}</strong></p>}
      </section>

      {jaskai && (
        <section className="stack no-print"><h2>Ask JaskAi to change it</h2>
          <form className="actions" onSubmit={(e) => { e.preventDefault(); void revise(); }}>
            <input style={{ flex: "1 1 260px" }} aria-label="What to change" value={ask} maxLength={500} placeholder="Make day 2 easier for my parents" onChange={(e) => setAsk(e.target.value)} />
            <button className="button" disabled={busy === "ask" || ask.trim().length < 3}>{busy === "ask" ? "Thinking" : "Suggest"}</button>
          </form>
          {offer && (
            <div className="quote stack" role="status"><h3>JaskAi&apos;s suggestion</h3>{offer.summary && <p>{offer.summary}</p>}
              <ol className="days">{offer.days.map((d, i) => <li key={i}>{d.items.map((x) => x.text).join(". ")}</li>)}</ol>
              <div className="actions"><button className="button" onClick={() => { change({ days: offer.days }); setOffer(null); setAsk(""); }}>Use this plan</button><button className="button plain" onClick={() => setOffer(null)}>Keep mine</button></div>
            </div>
          )}
        </section>
      )}

      <section className="steps"><h2>Day by day</h2>
        {t.days.map((d, i) => (
          <div className="trip-day" key={i}>
            <header><h3>Day {i + 1}{t.start_date && <span className="muted small"> {dayName(t.start_date, i)}</span>}</h3>
              <button className="icon" disabled={i === 0} aria-label={`Move day ${i + 1} earlier`} onClick={() => setDays((ds) => ds.map((x, k) => (k === i - 1 ? ds[i] : k === i ? ds[i - 1] : x)))}>Earlier</button>
              <button className="icon" disabled={i === t.days.length - 1} aria-label={`Move day ${i + 1} later`} onClick={() => setDays((ds) => ds.map((x, k) => (k === i + 1 ? ds[i] : k === i ? ds[i + 1] : x)))}>Later</button>
              <button className="icon" disabled={t.days.length === 1} aria-label={`Remove day ${i + 1}`} onClick={() => setDays((ds) => ds.filter((_, k) => k !== i))}>Remove</button>
            </header>
            {d.items.map((x, j) => (
              <div className="trip-item" key={j}>
                <textarea aria-label={`Day ${i + 1}, plan ${j + 1}`} rows={1} maxLength={300} value={x.text} onChange={(e) => day(i, (o) => ({ items: o.items.map((y, k) => (k === j ? { ...y, text: e.target.value } : y)) }))} />
                <input type="number" min={0} aria-label={`Cost in rupees, day ${i + 1}, plan ${j + 1}`} placeholder="₹ cost" value={x.cost || ""} onChange={(e) => day(i, (o) => ({ items: o.items.map((y, k) => (k === j ? { ...y, cost: Math.min(1e7, Math.max(0, Math.floor(Number(e.target.value)))) } : y)) }))} />
                <button className="icon" aria-label={`Remove plan ${j + 1} from day ${i + 1}`} onClick={() => day(i, (o) => ({ items: o.items.filter((_, k) => k !== j) }))}>Remove</button>
              </div>
            ))}
            <div className="no-print"><button className="button plain" disabled={d.items.length >= 20} onClick={() => day(i, (o) => ({ items: [...o.items, { text: "", cost: 0 }] }))}>Add to day {i + 1}</button></div>
          </div>
        ))}
        <div className="actions no-print">
          <button className="button plain" disabled={t.days.length >= 60} onClick={() => setDays((ds) => [...ds, { items: [] }])}>Add a day</button>
          <button className="button plain" onClick={() => print()}>Print or save as PDF</button>
          <button className="button plain" onClick={remove}>Delete trip</button>
        </div>
      </section>
      <div className="trip-bar dark"><span role={note?.bad ? "alert" : "status"}>{note?.text ?? (dirty ? "Unsaved changes" : "All changes saved")}</span>
        <button className="button yellow" disabled={!dirty || busy === "save"} onClick={save}>{busy === "save" ? "Saving" : "Save trip"}</button></div>
    </div>
  );
}
