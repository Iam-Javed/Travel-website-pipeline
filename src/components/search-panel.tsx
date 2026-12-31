"use client";
import Form from "next/form";
import { useLayoutEffect, useRef, useState } from "react";
import { CABINS, MONTHS } from "@/lib/schemas";
import { Icon, type IconName } from "./icon";
import { PlaceInput } from "./place-input";

const TABS: { id: string; label: string; icon: IconName }[] = [
  { id: "places", label: "Places", icon: "pin" }, { id: "flights", label: "Flights", icon: "plane" }, { id: "stays", label: "Stays", icon: "bed" },
  { id: "packages", label: "Packages", icon: "bag" }, { id: "sights", label: "Attractions", icon: "star" },
];
const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
export function SearchPanel() {
  const [tab, setTab] = useState("places");
  const [ends, setEnds] = useState({ from: "Chennai", to: "" });
  const [turn, setTurn] = useState(0);
  const row = useRef<HTMLDivElement>(null), mark = useRef<HTMLSpanElement>(null);
  // The marker is moved directly, so switching tabs draws only the form that changes.
  useLayoutEffect(() => {
    const place = () => {
      const b = row.current?.querySelector<HTMLElement>('[aria-selected="true"]');
      if (b && mark.current) mark.current.style.transform = `translateX(${b.offsetLeft}px) scaleX(${b.offsetWidth / 100})`;
    };
    place();
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [tab]);
  const pick = (id: string) => { setTab(id); row.current?.querySelector<HTMLElement>(`[data-tab=${id}]`)?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); };
  return (
    <div className="search-panel">
      <div className="seg" role="tablist" aria-label="What are you looking for" ref={row}
        onKeyDown={(e) => {
          const i = TABS.findIndex((t) => t.id === tab), to = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : -9;
          if (to === -9) return;
          const t = TABS[(to + TABS.length) % TABS.length]; pick(t.id); row.current?.querySelector<HTMLElement>(`[data-tab=${t.id}]`)?.focus();
        }}>
        {TABS.map((t) => <button key={t.id} role="tab" id={`tab-${t.id}`} data-tab={t.id} aria-selected={t.id === tab} aria-controls="search-form" tabIndex={t.id === tab ? 0 : -1} onClick={() => pick(t.id)}><Icon name={t.icon} />{t.label}</button>)}
        <span className="seg-mark" ref={mark} aria-hidden="true" />
      </div>
      <div id="search-form" role="tabpanel" aria-labelledby={`tab-${tab}`} key={tab} className="seg-body">
        {tab === "places" && <Form action="/destinations" className="search-row">
          <div className="cell wide"><PlaceInput /></div>
          <div className="cell"><label htmlFor="month">Month</label><select id="month" name="month" defaultValue=""><option value="">Any month</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></div>
          <div className="cell small-cell"><label htmlFor="days">Days</label><input id="days" name="days" type="number" inputMode="numeric" min={1} max={60} placeholder="Any" /></div>
          <div className="cell"><label htmlFor="budget">Budget each (₹)</label><input id="budget" name="budget" type="number" inputMode="numeric" min={1} step="any" placeholder="Any" /></div>
          <button className="button">Find places</button>
        </Form>}
        {tab === "flights" && <Form action="/flights" className="search-row">
          <div className="pair">
            <div className="cell"><label htmlFor="from">From</label><input id="from" name="from" required maxLength={80} value={ends.from} onChange={(e) => setEnds({ ...ends, from: e.target.value })} /></div>
            <button type="button" className="swap" aria-label="Swap from and to" style={{ transform: `rotate(${turn}deg)` }} onClick={() => { setTurn(turn + 180); setEnds({ from: ends.to, to: ends.from }); }}><Icon name="swap" size={20} /></button>
            <div className="cell"><label htmlFor="to">To</label><input id="to" name="to" required maxLength={80} placeholder="City or airport" value={ends.to} onChange={(e) => setEnds({ ...ends, to: e.target.value })} /></div>
          </div>
          <div className="cell"><label htmlFor="depart">Leave on</label><input id="depart" name="depart" type="date" required min={day(0)} defaultValue={day(30)} suppressHydrationWarning /></div>
          <div className="cell"><label htmlFor="until">Return (optional)</label><input id="until" name="until" type="date" min={day(0)} suppressHydrationWarning /></div>
          <div className="cell"><label htmlFor="cabin">Cabin</label><select id="cabin" name="cabin">{CABINS.map((c) => <option key={c}>{c}</option>)}</select></div>
          <button className="button">Ask for a quote</button>
        </Form>}
        {tab === "stays" && <Form action="/stays" className="search-row">
          <div className="cell wide"><label htmlFor="to">Where</label><input id="to" name="to" required maxLength={80} placeholder="City or area" /></div>
          <div className="cell"><label htmlFor="depart">Check in</label><input id="depart" name="depart" type="date" required min={day(0)} defaultValue={day(30)} suppressHydrationWarning /></div>
          <div className="cell"><label htmlFor="until">Check out</label><input id="until" name="until" type="date" required min={day(1)} defaultValue={day(33)} suppressHydrationWarning /></div>
          <div className="cell small-cell"><label htmlFor="rooms">Rooms</label><input id="rooms" name="rooms" type="number" inputMode="numeric" min={1} max={20} defaultValue={1} /></div>
          <button className="button">Ask for a quote</button>
        </Form>}
        {tab === "packages" && <Form action="/packages" className="search-row">
          <div className="cell wide"><label htmlFor="max">Price up to (₹)</label><input id="max" name="max" type="number" inputMode="numeric" min={1} step="any" placeholder="Any" /></div>
          <div className="cell wide"><label htmlFor="days">Up to days</label><input id="days" name="days" type="number" inputMode="numeric" min={1} max={60} placeholder="Any" /></div>
          <button className="button">Show packages</button>
        </Form>}
        {tab === "sights" && <Form action="/attractions" className="search-row">
          <div className="cell wide"><label htmlFor="q">Search attractions</label><input id="q" name="q" type="search" placeholder="Fort, temple, Kerala" /></div>
          <button className="button">Search</button>
        </Form>}
        <p className="seg-note">{tab === "flights" || tab === "stays" ? "We don't show live prices yet. Tell us what you need and a person sends you a written quote." : tab === "places" ? "Budget covers your stay, food and local travel. The journey there is extra." : ""}</p>
      </div>
    </div>
  );
}
