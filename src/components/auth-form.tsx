"use client";
import { useEffect, useRef } from "react";
import { unlockSpeech } from "@/lib/speech";
import { ApiForm, Field } from "./api-form";

/** Sign in or register. The tick box is the customer's own yes to being greeted aloud. */
export function AuthForm({ kind }: { kind: "login" | "register" }) {
  const tick = useRef<HTMLInputElement>(null);
  useEffect(() => { try { if (tick.current) tick.current.checked = localStorage.getItem("lt-voice") !== "off"; } catch {} }, []);
  const isNew = kind === "register";
  return (
    <ApiForm action={`/api/v1/auth/${kind}`} submit={isNew ? "Create an account" : "Sign in"} busy={isNew ? "Creating your account" : "Signing in"} goTo="/account"
      onStart={() => { if (tick.current?.checked) unlockSpeech(); }}
      onDone={() => { try { localStorage.setItem("lt-voice", tick.current?.checked ? "on" : "off"); sessionStorage.setItem("lt-greet", "1"); } catch {} }}>
      {isNew && <Field label="Name" name="name" autoComplete="name" />}
      <Field label="Email" name="email" type="email" autoComplete="email" />
      <Field label="Password" name="password" type="password" autoComplete={isNew ? "new-password" : "current-password"} hint={isNew ? "At least 10 characters." : undefined} />
      <label className="tick"><input ref={tick} type="checkbox" defaultChecked />Let JaskAi, the travel assistant, greet me aloud</label>
    </ApiForm>
  );
}
