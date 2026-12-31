export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

type Filters = { q?: string; theme?: string; region?: string; month?: number; days?: number; budget?: number; sort?: string };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const searchLabel = (s: Filters) =>
  [s.q, s.theme && cap(s.theme), s.region && (s.region === "india" ? "India" : "Abroad"), s.month && MONTHS[s.month - 1], s.days && plural(s.days, "day"), s.budget && inr(s.budget)].filter(Boolean).join(", ");
export function searchLink(s: Filters & { page?: number }) {
  const q = new URLSearchParams();
  for (const k of ["q", "theme", "region", "month", "days", "budget", "sort", "page"] as const) if (s[k] && !(k === "sort" && s[k] === "name") && !(k === "page" && s[k] === 1)) q.set(k, String(s[k]));
  return `/destinations?${q}`;
}
