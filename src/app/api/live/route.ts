export const dynamic = "force-dynamic";
/** Alive: the process answers. Kept apart from the database so an outage there doesn't restart every pod. */
export const GET = () => Response.json({ status: "ok" });
