import { query } from "@/lib/db";
export const dynamic = "force-dynamic";
/** Ready: the app can reach its database. */
export async function GET() {
  try { await query("SELECT 1"); return Response.json({ status: "ok" }); }
  catch { return Response.json({ status: "database unavailable" }, { status: 503 }); }
}
