import { notFound } from "next/navigation";
import { currentUser } from "./auth";
/** Every admin page calls this itself: a layout alone is not re-checked on each navigation. */
export async function adminOnly() {
  const u = await currentUser();
  if (u?.role !== "admin") notFound();
  return u;
}
