import type { Destination } from "./catalog";
import { inr, plural } from "./format.ts";
import type { TripDay } from "./schemas";
import { find, mentions, understand } from "./understand.ts";

export type Trip = {
  id: string; title: string; destination_slug: string | null; start_date: string | null; travellers: number; budget_inr: number | null;
  days: TripDay[]; notes: string; version: number;
};
export const TRIP = "SELECT id, title, destination_slug, to_char(start_date, 'YYYY-MM-DD') AS start_date, travellers, budget_inr, days, notes, version FROM trips";

export function draftDays(d: Destination, n: number): TripDay[] {
  const base = d.outline.map((o) => ({ items: [{ text: o, cost: 0 }] }));
  if (n <= base.length) return n === 1 ? base.slice(0, 1) : [...base.slice(0, n - 1), base.at(-1)!];
  const free = Array.from({ length: n - base.length }, () => ({ items: [{ text: "Free day. Add your own plan.", cost: 0 }] }));
  return base.length > 1 ? [...base.slice(0, -1), ...free, base.at(-1)!] : [...base, ...free];
}
/** Turns "seven days in Kashmir with family, ₹80,000" into a first draft, and says what it assumed. */
export function draftFrom(text: string, all: Destination[]) {
  const w = understand(text);
  const family = /\bfamily\b/i.test(text) && w.people === 1;
  const people = family ? 4 : /\b(couple|wife|husband|honeymoon|my partner)\b/i.test(text) && w.people === 1 ? 2 : w.people;
  // "From Chennai to Kashmir": the starting point is not where they want to go.
  const goal = text.replace(/\bfrom\s+[\p{L}]+(?=\s+to\b)/giu, "");
  const named = all.filter((d) => mentions(goal, d));
  const matches = named.length ? named : find(all, { ...w, people, budget: w.total ? Math.round(w.total / people) : undefined });
  const d = matches[0];
  if (!d) return null;
  const days = w.days ?? d.ideal_days;
  const low = d.budget_low * days * people, high = d.budget_high * days * people;
  const notes = [
    named.length ? "" : `You didn't name a place, so I chose ${d.name}${matches[1] ? `. ${matches.slice(1, 3).map((m) => m.name).join(" and ")} would fit too` : ""}.`,
    w.days ? "" : `You didn't say how long, so I used ${plural(days, "day")}, which suits ${d.name}.`,
    family ? "I counted a family as 4 people." : people === 1 && w.people === 1 ? "I planned for 1 person." : "",
    w.month && !d.best_months.includes(w.month) ? `The month you gave isn't one of the better ones for ${d.name}.` : "",
    `Staying, eating and getting around there costs about ${inr(low)} to ${inr(high)} for everyone. The journey there is extra.`,
    w.total ? (w.total < low ? `Your ${inr(w.total)} looks short of that. Fewer days would help.` : `Your ${inr(w.total)} covers the lower estimate${w.total >= high ? " and the higher one" : ""}, before the journey.`) : "",
  ].filter(Boolean).join(" ");
  return { destination: d, days: draftDays(d, days), travellers: people, budget: w.total || null, notes, title: `${d.name}, ${plural(days, "day")}` };
}
export const tripText = (t: Trip) => t.days.map((d, i) => `Day ${i + 1}: ${d.items.map((x) => `${x.text}${x.cost ? ` (${inr(x.cost)})` : ""}`).join("; ") || "nothing yet"}`).join("\n");
