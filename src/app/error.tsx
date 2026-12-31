"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="wrap section stack"><h1>This page didn&apos;t load</h1><p>The problem is on our side. Trying again often works.</p><button className="button" onClick={reset}>Try again</button></div>;
}
