import Link from "next/link";
export default function NotFound() {
  return <div className="wrap section stack"><h1>We can&apos;t find that page</h1><p>The link may be old, or the package may no longer be on sale.</p><Link className="button" href="/destinations">Browse destinations</Link></div>;
}
