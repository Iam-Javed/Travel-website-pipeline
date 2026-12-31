import type { Metadata } from "next";
import { RequestForm } from "@/components/request-form";
import { Scene } from "@/components/scene";
import { currentUser } from "@/lib/auth";
import { requestStart } from "@/lib/schemas";

export const metadata: Metadata = { title: "Stays" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const start = requestStart.parse(await searchParams);
  const u = await currentUser();
  return (
    <>
      <div className="immersive low"><div className="strip"><Scene slug="udaipur" first /></div><div className="hero-shade" aria-hidden="true" /><div className="wrap hero-text"><h1 className="huge long">Where are you staying?</h1></div></div>
      <div className="page-sheet"><div className="wrap"><div className="stack" style={{ maxWidth: 640, marginInline: "auto" }}>
        <p>We don't have live room prices yet, so we don't show any. Tell us what you need and a person sends you a written quote.</p>
        <RequestForm kind="stay" start={start} user={u && { name: u.name, email: u.email }} />
      </div></div></div>
    </>
  );
}
