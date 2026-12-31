import type { Metadata } from "next";
import type { ReactNode } from "react";
import { NavLink } from "@/components/nav";
import { staffOnly } from "@/lib/admin";
import { can, type Permission } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
const TABS: [Permission, string][] = [["enquiries", "Enquiries"], ["packages", "Packages"], ["destinations", "Destinations"], ["customers", "Customers"], ["jaskai", "JaskAi"], ["health", "Health"], ["activity", "Activity"]];
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const u = await staffOnly();
  return (
    <div className="admin"><div className="admin-wrap">
      <div className="admin-side"><h1>Control room</h1>
      <nav className="tabs" aria-label="Admin"><NavLink href="/admin" exact>Overview</NavLink>
        {TABS.filter(([p]) => can(u, p)).map(([p, label]) => <NavLink key={p} href={`/admin/${p}`}>{label}</NavLink>)}
        {u.role === "super_admin" && <NavLink href="/admin/team">Team</NavLink>}
      </nav></div>
      <div className="admin-main">{children}</div>
    </div></div>
  );
}
