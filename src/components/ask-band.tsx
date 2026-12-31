"use client";
import Link from "next/link";
import { openJaskai } from "./jaskai";
import { Orb } from "./orb";
export const AskBand = ({ signedIn }: { signedIn: boolean }) => (
  <div className="ask-band"><Orb size={120} mode="slow" />
    <div><h2>Tell JaskAi what you feel like</h2><p>Say it aloud or type it: a month, a mood, a budget. JaskAi answers from the places on this site.</p>
      {signedIn ? <button className="button white" onClick={openJaskai}>Talk to JaskAi</button> : <Link className="button white" href="/register">Create an account to talk</Link>}</div>
  </div>
);
