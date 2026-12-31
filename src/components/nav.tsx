"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";

export function NavLink({ href, exact, children }: { href: string; exact?: boolean; children: ReactNode }) {
  const path = usePathname();
  const here = path === href || (!exact && path.startsWith(href + "/"));
  return <Link href={href} prefetch aria-current={here ? "page" : undefined}>{children}</Link>;
}

export function SignOut() {
  const router = useRouter();
  return (
    <button className="link-button" onClick={async () => {
      await fetch("/api/v1/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    }}>Sign out</button>
  );
}
