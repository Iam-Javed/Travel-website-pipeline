"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icon";
import { openJaskai } from "./jaskai";
import { Orb } from "./orb";


export function BottomNav({ signedIn }: { signedIn: boolean }) {
  const path = usePathname();
  const item = (href: string, label: string, d: IconName) => {
    const here = href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
    return <Link href={href} prefetch aria-current={here ? "page" : undefined}><Icon name={d} size={23} />{label}</Link>;
  };
  const spots = ["/", "/destinations", ...(signedIn ? ["jaskai"] : []), "/packages", signedIn ? "/account" : "/login"];
  const at = spots.findIndex((s) => (s === "/" ? path === "/" : path === s || path.startsWith(s + "/") || (s === "/account" && path.startsWith("/trips"))));
  return (
    <nav className="bottom-nav dark" aria-label="Main, bottom">
      <span className="nav-mark" aria-hidden="true" style={{ width: `${100 / spots.length}%`, transform: `translateX(${Math.max(at, 0) * 100}%)`, opacity: at < 0 ? 0 : 1 }}><i /></span>
      {item("/", "Home", "home")}
      {item("/destinations", "Places", "pin")}
      {signedIn ? <button onClick={openJaskai}><Orb size={34} /><span className="sr">Ask </span>JaskAi</button> : null}
      {item("/packages", "Packages", "bag")}
      {signedIn ? item("/account", "Account", "you") : item("/login", "Sign in", "you")}
    </nav>
  );
}
