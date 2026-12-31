import { query } from "./db";
import type { Search } from "./schemas";

export type Destination = {
  slug: string; name: string; hindi: string; local_name: string | null; local_lang: string | null;
  region: "india" | "international"; place: string; elevation_m: number; summary: string; themes: string[];
  best_months: number[]; ideal_days: number; budget_low: number; budget_high: number;
  getting_there: string; getting_around: string; note: string | null;
  sights: { name: string; text: string }[]; outline: string[]; photo: string | null;
};
export type Package = {
  id: string; slug: string; destination_slug: string; title: string; category: string; days: number; nights: number;
  price_inr: number; summary: string; inclusions: string[]; exclusions: string[]; itinerary: string[];
  status: "draft" | "published"; destination: string; photo: string | null;
};

export const PAGE_SIZE = 9;
const escapeLike = (s: string) => s.replace(/[\\%_]/g, "\\$&");
const SORTS = { name: "name", price: "budget_low, name", "price-desc": "budget_low DESC, name", height: "elevation_m DESC, name" };

export async function searchDestinations(s: Search) {
  const where: string[] = [];
  const params: unknown[] = [];
  const add = (make: (p: string) => string, v: unknown) => { params.push(v); where.push(make(`$${params.length}`)); };
  if (s.q) add((p) => `(name ILIKE ${p} OR place ILIKE ${p} OR hindi ILIKE ${p} OR local_name ILIKE ${p} OR summary ILIKE ${p} OR sights::text ILIKE ${p})`, `%${escapeLike(s.q)}%`);
  if (s.region) add((p) => `region = ${p}`, s.region);
  if (s.theme) add((p) => `${p} = ANY(themes)`, s.theme);
  if (s.month) add((p) => `${p}::int = ANY(best_months)`, s.month);
  // Budget is for the whole trip per person. Without a trip length, the ideal length for each place is used.
  if (s.budget) {
    params.push(s.budget, s.days ?? null);
    where.push(`budget_low * COALESCE($${params.length}::int, ideal_days) <= $${params.length - 1}::int`);
  }
  const cond = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const [{ n }] = await query<{ n: number }>(`SELECT count(*)::int AS n FROM destinations ${cond}`, params);
  const pages = Math.max(1, Math.ceil(n / PAGE_SIZE));
  const page = Math.min(s.page, pages);
  const items = await query<Destination>(
    `SELECT * FROM destinations ${cond} ORDER BY ${SORTS[s.sort]} LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`, params);
  return { items, total: n, page, pages };
}

export const getDestination = async (slug: string) =>
  (await query<Destination>("SELECT * FROM destinations WHERE slug = $1", [slug]))[0];

export const suggest = (q: string) =>
  query<Pick<Destination, "slug" | "name" | "place">>(
    `SELECT slug, name, place FROM destinations WHERE name ILIKE $1 OR place ILIKE $1 OR hindi ILIKE $1 OR local_name ILIKE $1
     ORDER BY (name ILIKE $2) DESC, name LIMIT 6`, [`%${escapeLike(q)}%`, `${escapeLike(q)}%`]);

const PACKAGE = "SELECT p.*, d.name AS destination, d.photo FROM packages p JOIN destinations d ON d.slug = p.destination_slug";
export const listPackages = (opts: { drafts?: boolean; destination?: string } = {}) =>
  query<Package>(`${PACKAGE} WHERE ($1::boolean OR p.status = 'published') AND ($2::text IS NULL OR p.destination_slug = $2) ORDER BY p.price_inr`,
    [opts.drafts ?? false, opts.destination ?? null]);
export const getPackage = async (slug: string) =>
  (await query<Package>(`${PACKAGE} WHERE p.slug = $1 AND p.status = 'published'`, [slug]))[0];
