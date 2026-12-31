"use client";
import dynamic from "next/dynamic";
import { Orb } from "./orb";
import { useEffect, useState } from "react";

// Loaded only when someone signs in or opens it, so visitors never download it.
const Panel = dynamic(() => import("./jaskai-panel"), { ssr: false });
export const openJaskai = () => window.dispatchEvent(new Event("jaskai:open"));

export function Jaskai() {
  const [state, setState] = useState({ greet: false, openAt: 0 });
  useEffect(() => {
    const open = () => setState((s) => ({ ...s, openAt: s.openAt + 1 }));
    const greet = () => {
      try {
        if (sessionStorage.getItem("lt-greet") !== "1") return;
        sessionStorage.removeItem("lt-greet"); // once per sign-in
        setState((s) => ({ ...s, greet: true }));
      } catch {}
    };
    greet();
    window.addEventListener("jaskai:open", open);
    return () => window.removeEventListener("jaskai:open", open);
  }, []);
  return state.greet || state.openAt ? <Panel greet={state.greet} openAt={state.openAt} /> : null;
}
export const JaskaiButton = () => <button className="ask-jaskai" onClick={openJaskai}><Orb size={30} />Ask JaskAi</button>;
