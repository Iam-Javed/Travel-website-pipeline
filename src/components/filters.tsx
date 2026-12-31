"use client";
import Form from "next/form";
import { useCallback, useEffect, useRef, useState } from "react";
import { cap } from "@/lib/format";
import { Icon } from "./icon";
import { useSheet } from "@/lib/use-sheet";
import { MONTHS, THEMES, type Search } from "@/lib/schemas";

/** Beside the results on a computer, in a bottom sheet on a phone. */
export function FilterSheet({ s }: { s: Search }) {
  const [open, setOpen] = useState(false);
  const sheet = useRef<HTMLDivElement>(null), grip = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useSheet(sheet, grip, open, close);
  const [small, setSmall] = useState(false);
  useEffect(() => {
    const m = matchMedia("(max-width: 900px)"), set = () => setSmall(m.matches);
    set(); m.addEventListener("change", set);
    return () => m.removeEventListener("change", set);
  }, []);
  const count = [s.q, s.region, s.theme, s.month, s.days, s.budget].filter(Boolean).length;
  return (
    <>
      <button className="button plain filter-open" onClick={() => setOpen(true)} aria-expanded={open}><Icon name="tune" />{count ? `Filters (${count})` : "Filters"}</button>
      <div className={`scrim filter-scrim${open ? " open" : ""}`} onClick={close} aria-hidden="true" />
      <div className={`filter-sheet${open ? " open" : ""}`} ref={sheet} inert={small && !open}>
        <div className="grip" ref={grip}><strong>Filters</strong><button className="icon" onClick={close}>Done</button></div>
        <Filters s={s} />
      </div>
    </>
  );
}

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
