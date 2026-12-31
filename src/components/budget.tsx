"use client";
import { useState } from "react";
import { Rolling } from "./rolling";
import { plural } from "@/lib/format";

export function Budget({ low, high, ideal }: { low: number; high: number; ideal: number }) {
  const [days, setDays] = useState(ideal);
  const [people, setPeople] = useState(2);
  const bound = (v: string, max: number) => Math.min(max, Math.max(1, Math.floor(Number(v)) || 1));
  const n = days * people;
  return (
    <div className="panel stack">
      <h2>What it might cost</h2>
      <div className="two">
        <div><label htmlFor="b-days">Days</label><input id="b-days" type="number" min={1} max={60} value={days} onChange={(e) => setDays(bound(e.target.value, 60))} /></div>
        <div><label htmlFor="b-people">Travellers</label><input id="b-people" type="number" min={1} max={50} value={people} onChange={(e) => setPeople(bound(e.target.value, 50))} /></div>
      </div>
      <p className="sum" aria-live="polite"><Rolling value={low * n} /> to <Rolling value={high * n} /></p>
      <p className="small muted">Our estimate for {people === 1 ? "1 person" : `${people} people`} over {plural(days, "day")}: a mid-range room, food, local travel and entry tickets. It leaves out getting there and visas, and it is not a quote.</p>
    </div>
  );
}
