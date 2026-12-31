import "@fontsource-variable/hanken-grotesk";
import "@fontsource-variable/playfair-display/wght-italic.css";
import "@fontsource-variable/anek-devanagari";
import "@fontsource-variable/anek-tamil";
import "@fontsource-variable/anek-telugu";
import "@fontsource-variable/anek-malayalam";
import "@fontsource-variable/anek-kannada";
import "@fontsource-variable/anek-bangla";
import "./names.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { BottomNav } from "@/components/bottom-nav";
import { Jaskai, JaskaiButton } from "@/components/jaskai";
import { NavLink, SignOut } from "@/components/nav";
import { PageMotion } from "@/components/page-motion";
import { SiteHead } from "@/components/site-head";
import { Vitals } from "@/components/vitals";
import { currentUser, isStaff } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: "Let's Travel: plan trips in India and abroad", template: "%s | Let's Travel" },
  description: "Find where to go by month, trip length and budget, then send one enquiry for a written quote.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0d1a3a" };

export default async function Layout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  const signedIn = !!user && (!user.mfa_on || user.mfa);
  return (
    <html lang="en-IN">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <SiteHead>
            <Link href="/" className="brand">Let&apos;s Travel</Link>
            <nav aria-label="Main">
              <NavLink href="/destinations">Destinations</NavLink>
              <NavLink href="/flights">Flights</NavLink>
              <NavLink href="/stays">Stays</NavLink>
              <NavLink href="/packages">Packages</NavLink>
              {isStaff(user) && <NavLink href="/admin">Admin</NavLink>}
              {user ? <><NavLink href="/trips">Trips</NavLink><NavLink href="/account">Account</NavLink><SignOut /></> : <NavLink href="/login">Sign in</NavLink>}
            </nav>
        </SiteHead>
        <main id="main"><PageMotion>{children}</PageMotion></main>
        <footer className="site-foot dark">
          <div className="wrap">
            <p>Daily costs on this site are planning estimates, not supplier prices. Nothing is booked or charged here: you send an enquiry and get a written quote.</p>
            <nav className="actions" aria-label="More"><Link href="/attractions">Attractions</Link><Link href="/compare">Compare places</Link><Link href="/enquiry">Send an enquiry</Link></nav>
          </div>
        </footer>
        <BottomNav signedIn={signedIn} />
        {signedIn && <><JaskaiButton /><Jaskai /></>}
        <Vitals />
      </body>
    </html>
  );
}
