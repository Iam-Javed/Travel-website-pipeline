import "@fontsource-variable/anek-latin/standard.css";
import "@fontsource-variable/anek-devanagari";
import "@fontsource-variable/anek-tamil";
import "@fontsource-variable/anek-telugu";
import "@fontsource-variable/anek-malayalam";
import "@fontsource-variable/anek-kannada";
import "@fontsource-variable/anek-bangla";
import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { NavLink, SignOut } from "@/components/nav";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: "Let's Travel: plan trips in India and abroad", template: "%s | Let's Travel" },
  description: "Find where to go by month, trip length and budget, then send one enquiry for a written quote.",
};

export default async function Layout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en-IN">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="site-head dark">
          <div className="wrap">
            <Link href="/" className="brand">Let&apos;s Travel</Link>
            <nav aria-label="Main">
              <NavLink href="/destinations">Destinations</NavLink>
              <NavLink href="/packages">Packages</NavLink>
              {user?.role === "admin" && <NavLink href="/admin">Admin</NavLink>}
              {user ? <><NavLink href="/account">Account</NavLink><SignOut /></> : <NavLink href="/login">Sign in</NavLink>}
            </nav>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="site-foot dark">
          <div className="wrap">
            <p>Daily costs on this site are planning estimates, not supplier prices. Nothing is booked or charged here: you send an enquiry and get a written quote.</p>
            <Link href="/enquiry">Send an enquiry</Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
