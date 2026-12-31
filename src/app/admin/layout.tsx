import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { NavLink } from "@/components/nav";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export default async function AdminLayout({ children }: { children: ReactNode }) {
  if ((await currentUser())?.role !== "admin") notFound();
  return (
    <div className="wrap section">
      <h1 style={{ marginBottom: 12 }}>Admin</h1>
      <nav className="tabs" aria-label="Admin"><NavLink href="/admin" exact>Enquiries</NavLink><NavLink href="/admin/packages">Packages</NavLink><NavLink href="/admin/activity">Activity</NavLink></nav>
      {children}
    </div>
  );
}
