import { route } from "@/lib/api";
import { searchSights } from "@/lib/catalog";
import { sightSearch } from "@/lib/schemas";
export const GET = route(async (req) => searchSights(sightSearch.parse(Object.fromEntries(new URL(req.url).searchParams))));
