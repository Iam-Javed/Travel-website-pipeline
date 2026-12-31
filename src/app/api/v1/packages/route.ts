import { route } from "@/lib/api";
import { searchPackages } from "@/lib/catalog";
import { packageSearch } from "@/lib/schemas";
export const GET = route(async (req) => searchPackages(packageSearch.parse(Object.fromEntries(new URL(req.url).searchParams))));
