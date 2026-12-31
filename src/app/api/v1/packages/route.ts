import { route } from "@/lib/api";
import { listPackages } from "@/lib/catalog";
export const dynamic = "force-dynamic";
export const GET = route(async () => listPackages());
