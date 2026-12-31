import { route } from "@/lib/api";
import { searchDestinations } from "@/lib/catalog";
import { searchInput } from "@/lib/schemas";
export const GET = route(async (req) => searchDestinations(searchInput.parse(Object.fromEntries(new URL(req.url).searchParams))));
