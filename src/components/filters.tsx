"use client";
import Form from "next/form";
import { useRef } from "react";
import { cap } from "@/lib/format";
import { MONTHS, THEMES, type Search } from "@/lib/schemas";

/** An ordinary search form that also submits itself when a choice changes. */
export function Filters({ s }: { s: Search }) {
  const button = useRef<HTMLButtonElement>(null);
  const go = () => button.current?.form?.requestSubmit();
  return (
    <Form action="/destinations" className="filters" key={JSON.stringify(s)}>
      <div className="wide"><label htmlFor="q">Search</label><input id="q" name="q" type="search" defaultValue={s.q} placeholder="Place, state or sight" /></div>
      <div><label htmlFor="region">Region</label>
        <select id="region" name="region" defaultValue={s.region ?? ""} onChange={go}><option value="">India and abroad</option><option value="india">India</option><option value="international">Abroad</option></select></div>
      <div><label htmlFor="theme">Type of place</label>
        <select id="theme" name="theme" defaultValue={s.theme ?? ""} onChange={go}><option value="">Any</option>{THEMES.map((t) => <option key={t} value={t}>{cap(t)}</option>)}</select></div>
      <div><label htmlFor="month">Good in</label>
        <select id="month" name="month" defaultValue={s.month ?? ""} onChange={go}><option value="">Any month</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></div>
      <div><label htmlFor="days">Days</label><input id="days" name="days" type="number" min={1} max={60} defaultValue={s.days} /></div>
      <div><label htmlFor="budget">Budget per person (₹)</label><input id="budget" name="budget" type="number" min={1} step="any" defaultValue={s.budget} /></div>
      <div><label htmlFor="sort">Sort by</label>
        <select id="sort" name="sort" defaultValue={s.sort} onChange={go}><option value="name">Name</option><option value="price">Lowest cost first</option><option value="price-desc">Highest cost first</option><option value="height">Highest altitude first</option></select></div>
      <div className="wide"><button ref={button} className="button">Show places</button></div>
    </Form>
  );
}
