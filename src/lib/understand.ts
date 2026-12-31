import type { Destination } from "./catalog";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const THEME_WORDS: Record<string, RegExp> = {
  mountains: /\b(mountains?|hills?|himalayas?|snow|cold|hill stations?)\b/i, beach: /\b(beach(es)?|sea|coast|island)\b/i,
  heritage: /\b(heritage|history|historical|forts?|palaces?|monuments?|temples?)\b/i, spiritual: /\b(spiritual|pilgrimage|holy|temples?|ashram|yoga)\b/i,
  nature: /\b(nature|forest|green|tea|wildlife|lakes?|quiet)\b/i, city: /\b(city|cities|shopping|nightlife|museums?)\b/i,
  adventure: /\b(adventure|trek(king)?|rafting|biking|hik(e|ing))\b/i,
};
/** Reads the plain facts out of a request: days, budget, month, kind of place. Used for lookup, never shown as an answer. */
export function understand(text: string, month = new Date().getMonth() + 1) {
  const t = text.replace(/,(?=\d)/g, "");
  const words: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  const d = t.match(/\b(\d{1,2}|two|three|four|five|six|seven|eight|nine|ten)[ -]?(days?|nights?)\b/i);
  const days = d ? Math.min(60, Number(d[1]) || words[d[1].toLowerCase()]) || undefined : /\bweekend\b/i.test(t) ? 2 : /\b(a|one) week\b/i.test(t) ? 7 : undefined;
  const b = t.match(/(?:₹|\brs\.?|\binr|\bbudget\D{0,20}|\bunder|\bwithin|\bbelow)\s*(\d+(?:\.\d+)?)\s*(k|thousand|lakhs?|l)?\b/i) ?? t.match(/\b(\d+(?:\.\d+)?)\s*(k|thousand|lakhs?)\b/i);
  const unit = b?.[2]?.toLowerCase();
  const total = b ? Number(b[1]) * (!unit ? 1 : unit[0] === "l" ? 100_000 : 1000) : 0;
  const people = Number(t.match(/\b(\d{1,2}) (?:people|persons?|adults|of us|friends|travellers)\b/i)?.[1]) || 1;
  const named = MONTHS.findIndex((m) => new RegExp(`\\b(${m}${m === "May" ? "" : `|${m.slice(0, 3)}`})\\b`, m === "May" || m === "March" ? "" : "i").test(t));
  return {
    days, people, total: total >= 500 ? Math.round(total) : 0, budget: total >= 500 ? Math.round(total / people) : undefined,
    month: named >= 0 ? named + 1 : /\bnext month\b/i.test(t) ? (month % 12) + 1 : /\bthis month\b/i.test(t) ? month : undefined,
    themes: Object.keys(THEME_WORDS).filter((k) => THEME_WORDS[k].test(t)),
    region: /\b(abroad|international|foreign|overseas)\b/i.test(t) ? ("international" as const) : /\b(in india|domestic|within india)\b/i.test(t) ? ("india" as const) : undefined,
  };
}
type Wish = ReturnType<typeof understand>;
export const named = (text: string, d: Destination) =>
  new RegExp(`\\b${d.name}\\b`, "i").test(text) || text.includes(d.hindi) || (!!d.local_name && text.includes(d.local_name));
/** Also when only the state or region is named, like Kerala or Kashmir. */
export const mentions = (text: string, d: Destination) => {
  return named(text, d) ||
    (d.slug === "srinagar" && /\bkashmir\b/i.test(text)) || (d.region === "india" && d.place !== d.name && new RegExp(`\\b${d.place}\\b`, "i").test(text));
};
export function find(all: Destination[], w: Wish) {
  if (!w.days && !w.budget && !w.month && !w.themes.length && !w.region) return [];
  return all.filter((d) =>
    (!w.region || d.region === w.region) && (!w.month || d.best_months.includes(w.month)) &&
    (!w.themes.length || w.themes.some((t) => d.themes.includes(t))) &&
    (!w.budget || d.budget_low * (w.days ?? d.ideal_days) <= w.budget))
    .sort((a, b) => Math.abs(a.ideal_days - (w.days ?? a.ideal_days)) - Math.abs(b.ideal_days - (w.days ?? b.ideal_days)) || a.budget_low - b.budget_low);
}
