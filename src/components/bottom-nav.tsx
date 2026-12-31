"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { openJaskai } from "./jaskai";

const P = {
  home: "M4 11 12 4l8 7v9h-5v-6H9v6H4z", places: "M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.800 7 11 7 11zm0-8.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
  packs: "M4 8h16v12H4zM9 8V5h6v3M4 13h16", you: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 8c1-4 4-5 8-5s7 1 8 5",
};
const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

export function BottomNav({ signedIn }: { signedIn: boolean }) {
  const path = usePathname();
  const item = (href: string, label: string, d: string) => {
    const here = href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
    return <Link href={href} prefetch aria-current={here ? "page" : undefined}><Icon d={d} />{label}</Link>;
  };
  const spots = ["/", "/destinations", ...(signedIn ? ["jaskai"] : []), "/packages", signedIn ? "/account" : "/login"];
  const at = spots.findIndex((s) => (s === "/" ? path === "/" : path === s || path.startsWith(s + "/") || (s === "/account" && path.startsWith("/trips"))));
  return (
    <nav className="bottom-nav dark" aria-label="Main, bottom">
      <span className="nav-mark" aria-hidden="true" style={{ width: `${100 / spots.length}%`, transform: `translateX(${Math.max(at, 0) * 100}%)`, opacity: at < 0 ? 0 : 1 }}><i /></span>
      {item("/", "Home", P.home)}
      {item("/destinations", "Places", P.places)}
      {signedIn ? <button onClick={openJaskai}><span className="wave idle" aria-hidden="true"><i /><i /><i /><i /><i /></span>JaskAi</button> : null}
      {item("/packages", "Packages", P.packs)}
      {signedIn ? item("/account", "Account", P.you) : item("/login", "Sign in", P.you)}
    </nav>
  );
}
