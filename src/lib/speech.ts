"use client";
import type { Lang } from "./schemas";

export type SpeakOptions = { lang: Lang; rate: number; volume: number; voice?: string; onEnd?: () => void };
let current: SpeechSynthesisUtterance[] = []; // kept, or some browsers drop them and never report the end
let run = 0;
export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** Called inside a tap, so iPhones allow speech a moment later. Makes no sound. */
export function unlockSpeech() {
  if (!canSpeak()) return;
  const u = new SpeechSynthesisUtterance(" ");
  u.volume = 0;
  speechSynthesis.speak(u);
}
export function stopSpeaking() {
  run++;
  current = [];
  if (canSpeak()) speechSynthesis.cancel();
}
export const voicesFor = (lang: Lang) =>
  canSpeak() ? speechSynthesis.getVoices().filter((v) => v.lang.replace("_", "-").toLowerCase().startsWith(lang.slice(0, 2))) : [];
function choose(lang: Lang, name?: string) {
  const all = voicesFor(lang);
  return all.find((v) => v.name === name) ?? all.find((v) => v.lang.replace("_", "-") === lang && /natural|online|google|premium|enhanced/i.test(v.name)) ??
    all.find((v) => v.lang.replace("_", "-") === lang) ?? all[0];
}

/** Resolves true once sound really starts, or false if the browser blocks it. Tries once, never in a loop. */
export function speak(text: string, o: SpeakOptions): Promise<boolean> {
  if (!canSpeak()) return Promise.resolve(false);
  stopSpeaking();
  const mine = run;
  // Short pieces: Chrome goes silent partway through one long one.
  const parts = (text.match(/[^.!?।]+[.!?।]*\s*/g) ?? [text]).map((s) => s.trim()).filter(Boolean);
  const voice = choose(o.lang, o.voice);
  return new Promise((done) => {
    const timer = setTimeout(() => { if (mine === run) stopSpeaking(); done(false); }, 2500);
    const fail = () => { clearTimeout(timer); done(false); };
    current = parts.map((p, i) => {
      const u = new SpeechSynthesisUtterance(p);
      u.lang = voice?.lang ?? o.lang; u.rate = o.rate; u.volume = o.volume;
      if (voice) u.voice = voice;
      if (i === 0) u.onstart = () => { clearTimeout(timer); done(true); };
      if (i === parts.length - 1) u.onend = () => { if (mine === run) o.onEnd?.(); };
      u.onerror = () => { fail(); if (mine === run) o.onEnd?.(); };
      return u;
    });
    if (!current.length) return fail();
    current.forEach((u) => speechSynthesis.speak(u));
  });
}

type Result = { isFinal: boolean; 0: { transcript: string } };
interface Recognition {
  lang: string; interimResults: boolean; continuous: boolean; start(): void; abort(): void; stop(): void;
  onresult: ((e: { results: ArrayLike<Result> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
}
type W = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
const Ctor = () => (typeof window === "undefined" ? undefined : (window as unknown as W).SpeechRecognition ?? (window as unknown as W).webkitSpeechRecognition);
export const canListen = () => !!Ctor();
const TROUBLE: Record<string, string> = {
  "not-allowed": "The microphone is blocked for this site. You can type instead, or allow it in your browser's site settings.",
  "service-not-allowed": "This browser doesn't allow voice typing here. You can type instead.",
  "audio-capture": "No microphone was found. You can type instead.",
  "no-speech": "I didn't hear anything. Tap the microphone to try again.",
  network: "Voice typing needs a connection, and it dropped. Try again or type.",
  "language-not-supported": "This browser can't listen in that language. You can type instead.",
};
/** Listens for one sentence. Returns a function that stops it. */
export function listen(lang: Lang, on: { words(t: string): void; done(t: string): void; trouble(m: string): void }) {
  const C = Ctor();
  if (!C) { on.trouble(TROUBLE["service-not-allowed"]); return () => {}; }
  const r = new C();
  let text = "", over = false;
  r.lang = lang; r.interimResults = true; r.continuous = false;
  r.onresult = (e) => { text = Array.from(e.results).map((x) => x[0].transcript).join(" "); on.words(text); };
  r.onerror = (e) => { if (over) return; over = true; if (e.error !== "aborted") on.trouble(TROUBLE[e.error] ?? "Listening stopped. Try again or type."); };
  r.onend = () => { if (over) return; over = true; if (text.trim()) on.done(text.trim()); else on.trouble(TROUBLE["no-speech"]); };
  try { r.start(); } catch { over = true; on.trouble("Listening stopped. Try again or type."); }
  return () => { over = true; r.abort(); };
}
