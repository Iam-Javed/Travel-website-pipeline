import { notFound, redirect } from "next/navigation";
import { can, currentUser, isStaff, type Permission, type User } from "./auth";

/** Every admin page calls this itself: a layout alone is not re-checked on each navigation. */
export async function staffOnly(permission?: Permission): Promise<User> {
  const u = await currentUser();
  if (!u || !isStaff(u)) notFound();
  if (!u.mfa) redirect("/security");
  if (permission && !can(u, permission)) notFound();
  return u;
}
export async function ownerOnly(): Promise<User> {
  const u = await staffOnly();
  if (u.role !== "super_admin") notFound();
  return u;
}
