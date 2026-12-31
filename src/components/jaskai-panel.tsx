"use client";
import { FastLink as Link } from "@/components/fast-link";
import { usePathname } from "next/navigation";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { inr } from "@/lib/format";
import { LANGUAGES, type Card, type JaskaiSession, type Lang, type VoicePrefs } from "@/lib/schemas";
import { canListen, canSpeak, listen, speak, stopSpeaking, unlockSpeech, voicesFor } from "@/lib/speech";
import { Icon } from "./icon";
import { Orb } from "./orb";
import { useSheet } from "@/lib/use-sheet";

type Line = { id: number; role: "user" | "assistant"; content: string; cards?: Card[]; trouble?: boolean };
type Mode = "idle" | "listening" | "thinking" | "speaking";
const STATUS: Record<Mode, string> = { idle: "Ready", listening: "Listening", thinking: "Thinking", speaking: "Speaking" };
const HELLO: Partial<Record<Lang, string>> = {
  "hi-IN": "नमस्ते! मैं जस्क एआई हूँ, आपका यात्रा सहायक। आप कहाँ घूमना चाहेंगे?",
  "ta-IN": "வணக்கம்! நான் ஜஸ்க் ஏஐ, உங்கள் பயண உதவியாளர். எங்கே பயணம் செய்ய விரும்புகிறீர்கள்?",
  "te-IN": "నమస్తే! నేను జస్క్ ఏఐ, మీ ప్రయాణ సహాయకుడిని. మీరు ఎక్కడికి వెళ్లాలనుకుంటున్నారు?",
};
const greeting = (s: JaskaiSession, lang: Lang) => HELLO[lang] ?? s.welcome.replace(/^(Welcome|Hello|Hi|Namaste)\b/i, (w) => `${w}, ${s.name}`);

const Bubble = memo(function Bubble({ l, onGo, fresh }: { l: Line; onGo: () => void; fresh: boolean }) {
  return (
    <li className={`say ${l.role}${l.trouble ? " trouble" : ""}`}>
      <span className="sr">{l.role === "user" ? "You said:" : "JaskAi:"}</span>
      {l.role === "assistant" && fresh ? <p><span className="sr">{l.content}</span><span aria-hidden="true">{l.content.split(/(?<=\s)/).map((w, i) => <span className="word" key={i} style={{ animationDelay: `${Math.min(i * 28, 1400)}ms` }}>{w}</span>)}</span></p> : <p>{l.content}</p>}
      {l.cards?.map((c) => (
        <Link key={c.slug} href={`/destinations/${c.slug}`} className="say-card" onClick={onGo}>
          <strong>{c.name}</strong><span>{c.days} days from about {inr(c.from)} a person</span>
        </Link>
      ))}
    </li>
  );
});

export default function JaskaiPanel({ greet, openAt }: { greet: boolean; openAt: number }) {
  const page = usePathname();
  const [s, setS] = useState<JaskaiSession | null>(null);
  const [problem, setProblem] = useState("");
  const [open, setOpen] = useState(false);
  const [peek, setPeek] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [mode, setMode] = useState<Mode>("idle");
  const [lines, setLines] = useState<Line[]>([]);
  const [heard, setHeard] = useState("");
  const [hint, setHint] = useState("");
  const [text, setText] = useState("");
  const [prefs, setPrefs] = useState<VoicePrefs>({});
  const [settings, setSettings] = useState(false);
  const [chat, setChat] = useState(!canListen());
  const sheet = useRef<HTMLElement>(null), grip = useRef<HTMLElement>(null), end = useRef<HTMLDivElement>(null), box = useRef<HTMLInputElement>(null);
  const id = useRef(0), talking = useRef(false), stopEar = useRef(() => {}), request = useRef<AbortController | null>(null), greeted = useRef(false);
  const lang = prefs.lang && s?.languages.includes(prefs.lang) ? prefs.lang : "en-IN";
  const voiceOn = !!s?.voice && prefs.on !== false;
  // Read by callbacks that outlive a render.
  const now = useRef({ lang, voiceOn, prefs, rate: 1, lines, page });
  useEffect(() => { now.current = { lang, voiceOn, prefs, rate: prefs.rate ?? s?.rate ?? 1, lines, page }; });

  const add = useCallback((l: Omit<Line, "id">) => setLines((old) => [...old, { ...l, id: ++id.current }]), []);
  const say = useCallback(async (words: string, after?: () => void) => {
    const n = now.current;
    setMode("speaking");
    const started = await speak(words, { lang: n.lang, rate: n.rate, volume: n.prefs.volume ?? 1, voice: n.prefs.voice, onEnd: () => { setMode((m) => (m === "speaking" ? "idle" : m)); after?.(); } });
    if (!started) setMode((m) => (m === "speaking" ? "idle" : m));
    return started;
  }, []);
  const quiet = useCallback(() => { talking.current = false; stopSpeaking(); stopEar.current(); setHeard(""); setMode((m) => (m === "thinking" ? m : "idle")); }, []);
  const save = useCallback((p: VoicePrefs) => {
    setPrefs((old) => ({ ...old, ...p }));
    if (p.on !== undefined) try { localStorage.setItem("lt-voice", p.on ? "on" : "off"); } catch {}
    void fetch("/api/v1/jaskai", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) }).catch(() => {});
  }, []);

  useEffect(() => {
    let gone = false;
    fetch("/api/v1/jaskai").then(async (r) => {
      const j = await r.json();
      if (gone) return;
      if (!r.ok) return setProblem(j.error.message);
      if (j.data.off) return setProblem("JaskAi is switched off right now. Search and enquiries still work.");
      setS(j.data); setPrefs(j.data.prefs);
    }).catch(() => !gone && setProblem("I couldn't connect. Check your internet and reload the page."));
    return () => { gone = true; stopSpeaking(); stopEar.current(); request.current?.abort(); };
  }, []);

  // The welcome: shown at once, spoken once if the browser and the customer allow it.
  useEffect(() => {
    if (!s || greeted.current) return;
    greeted.current = true;
    const l = s.prefs.lang && s.languages.includes(s.prefs.lang) ? s.prefs.lang : "en-IN";
    const words = greeting(s, l);
    add({ role: "assistant", content: words });
    if (!greet || !s.autoGreet) return;
    setPeek(true);
    let local = "";
    try { local = localStorage.getItem("lt-voice") ?? ""; } catch {}
    if (local === "off" && s.prefs.on !== false) save({ on: false });
    if (!s.voice || local === "off" || s.prefs.on === false) return;
    void say(words).then((ok) => setBlocked(!ok && canSpeak()));
  }, [s, greet, add, say, save]);

  useEffect(() => { if (openAt) { setOpen(true); setPeek(false); } }, [openAt]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [lines, open, heard, mode, chat]);
  const close = useCallback(() => { setOpen(false); quiet(); }, [quiet]);
  useSheet(sheet, grip, open, close);
  useEffect(() => { if (open && matchMedia("(min-width: 901px)").matches) box.current?.focus(); }, [open]);
  const leave = useCallback(() => { if (matchMedia("(max-width: 900px)").matches) setOpen(false); }, []);

  const ear = useCallback(() => {
    navigator.vibrate?.(8);
    stopSpeaking(); stopEar.current(); setHint(""); setHeard(""); setMode("listening"); talking.current = true;
    stopEar.current = listen(now.current.lang, {
      words: setHeard,
      done: (t) => { setHeard(""); void send.current(t); },
      trouble: (m) => { talking.current = false; setHeard(""); setMode("idle"); setHint(m); },
    });
  }, []);
  const send = useRef(async (_: string) => {});
  useEffect(() => {
    send.current = async (words: string) => {
      const q = words.trim().slice(0, 2000);
      if (!q) return;
      request.current?.abort();
      const ac = (request.current = new AbortController());
      stopSpeaking(); setHint(""); setText(""); add({ role: "user", content: q }); setMode("thinking");
      try {
        const turns = [...now.current.lines.filter((l) => !l.trouble), { role: "user" as const, content: q }].slice(-12).map(({ role, content }) => ({ role, content }));
        const r = await fetch("/api/v1/jaskai", { method: "POST", signal: ac.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: turns, page: now.current.page, lang: now.current.lang }) });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error.message);
        add({ role: "assistant", content: j.data.text, cards: j.data.cards });
        setMode("idle");
        // After a spoken question, listen again when the answer ends, like a conversation.
        const again = () => { if (talking.current) ear(); };
        if (now.current.voiceOn) { if (!(await say(j.data.text, again)) && canSpeak()) setHint("Your browser blocked the sound. Tap Speak to hear the answer."); }
        else again();
      } catch (e) {
        if (ac.signal.aborted) return;
        talking.current = false; setMode("idle");
        add({ role: "assistant", trouble: true, content: e instanceof TypeError ? "I lost the connection. Your question is still there; send it again." : e instanceof Error ? e.message : "Something went wrong. Try again." });
        setText(q);
      }
    };
  });

  const last = lines.findLast((l) => l.role === "assistant" && !l.trouble);
  const replay = () => { if (last) { setBlocked(false); setHint(""); void say(last.content); } };
  const toggle = () => { const on = !voiceOn; if (!on) stopSpeaking(); else unlockSpeech(); save({ on }); };

  const asked = lines.findLast((l) => l.role === "user");
  const newest = lines.at(-1);
  if (!s && !problem) return openAt ? <aside className="jask open" ref={sheet} aria-label="JaskAi"><div className="stage"><Orb mode="thinking" size={150} /><p>Connecting</p></div></aside> : null;
  return (
    <>
      {peek && !open && last && (
        <aside className="peek" aria-label="Welcome from JaskAi">
          <Orb mode={mode} size={52} />
          <p role="status">{last.content}</p>
          <div className="peek-actions">
            {blocked ? <button className="button white" onClick={replay}>Speak</button>
              : mode === "speaking" ? <button className="button ghost" onClick={quiet}>Stop speaking</button> : null}
            <button className="button white" onClick={() => { setPeek(false); setOpen(true); }}>Reply</button>
            <button className="button ghost" onClick={() => { setPeek(false); quiet(); }}>Not now</button>
          </div>
        </aside>
      )}
      <div className={`scrim${open ? " open" : ""}`} onClick={close} aria-hidden="true" />
      <aside className={`jask${open ? " open" : ""}`} ref={sheet} aria-label="JaskAi travel assistant" inert={!open}>
        <header ref={grip} className="grip">
          <div><strong>JaskAi</strong><span role="status" className="small">{problem ? "Offline" : !s?.connected ? "Site search only" : STATUS[mode]}</span></div>
          {s?.voice && canSpeak() && <button className="round" onClick={toggle} aria-pressed={!voiceOn} aria-label={voiceOn ? "Mute" : "Unmute"}><Icon name={voiceOn ? "sound" : "mute"} /></button>}
          <button className="round" onClick={() => setSettings(!settings)} aria-expanded={settings} aria-label="Voice"><Icon name="tune" /></button>
        </header>
        {settings && s && <Settings s={s} lang={lang} prefs={prefs} save={save} test={() => void say(greeting(s, lang))} />}
        {chat ? (
          <div className="talk" tabIndex={0} role="region" aria-label="Conversation">
            <ul aria-live="polite">{lines.map((l) => <Bubble key={l.id} l={l} onGo={leave} fresh={l.id === newest?.id} />)}</ul>
            {heard && <p className="heard">{heard}</p>}
            {mode === "thinking" && <p className="dots" role="status"><span className="sr">JaskAi is thinking</span><i /><i /><i /></p>}
            <div ref={end} />
          </div>
        ) : (
          <div className="stage" tabIndex={0} role="region" aria-label="Conversation">
            <Orb mode={mode} size={150} />
            <div className="stage-text" aria-live="polite">
              {heard ? <p className="said">{heard}</p> : asked && <p className="asked">{asked.content}</p>}
              {mode === "thinking" ? <p className="said">Looking through the places here</p>
                : !heard && newest?.role === "assistant" && <ul><Bubble key={newest.id} l={newest} onGo={leave} fresh /></ul>}
            </div>
          </div>
        )}
        {(hint || problem) && <p className="jask-hint" role="alert">{problem || hint}</p>}
        {!problem && chat && (
          <form className="ask" onSubmit={(e) => { e.preventDefault(); talking.current = false; stopEar.current(); void send.current(text); }}>
            <input ref={box} aria-label="Message to JaskAi" value={text} maxLength={2000} placeholder="Ask about a trip" onChange={(e) => setText(e.target.value)} />
            <button className="button white" disabled={mode === "thinking" || !text.trim()}>Send</button>
          </form>
        )}
        <div className="jask-dock">
          <button className="round" onClick={close} aria-label="Close"><Icon name="close" /></button>
          {!problem && (mode === "speaking" || mode === "listening" ? <button className={`mic ${mode}`} onClick={quiet} aria-label="Stop"><Icon name="stop" size={28} fill /></button>
            : voiceOn && last && (hint.includes("Speak") || blocked) ? <button className="mic" onClick={replay} aria-label="Speak"><Icon name="sound" size={28} /></button>
            : canListen() ? <button className="mic" onClick={ear} disabled={mode === "thinking"} aria-label="Talk"><Icon name="mic" size={28} /></button> : null)}
          <button className="round" onClick={() => setChat(!chat)} aria-pressed={chat} aria-label={chat ? "Back to voice" : "Type instead"}><Icon name={chat ? "mic" : "keys"} /></button>
        </div>
        <p className="jask-note">Messages go to JaskAi and the AI services behind it. Talking uses your browser&apos;s speech service. Don&apos;t share passport or card numbers.</p>
      </aside>
    </>
  );
}

function Settings({ s, lang, prefs, save, test }: { s: JaskaiSession; lang: Lang; prefs: VoicePrefs; save: (p: VoicePrefs) => void; test: () => void }) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (!canSpeak()) return;
    const load = () => setVoices(voicesFor(lang));
    load();
    speechSynthesis.addEventListener?.("voiceschanged", load);
    return () => speechSynthesis.removeEventListener?.("voiceschanged", load);
  }, [lang]);
  return (
    <div className="voice-settings">
      <div><label htmlFor="v-lang">Language</label><select id="v-lang" value={lang} onChange={(e) => save({ lang: e.target.value as Lang, voice: "" })}>{s.languages.map((l) => <option key={l} value={l}>{LANGUAGES[l]}</option>)}</select></div>
      {canSpeak() && <>
        <div><label htmlFor="v-voice">Voice</label><select id="v-voice" value={prefs.voice ?? ""} onChange={(e) => save({ voice: e.target.value })}><option value="">Best on this device</option>{voices.map((v) => <option key={v.voiceURI} value={v.name}>{v.name}</option>)}</select></div>
        <div><label htmlFor="v-rate">Speed</label><input id="v-rate" type="range" min={0.7} max={1.4} step={0.1} defaultValue={prefs.rate ?? s.rate} onChange={(e) => save({ rate: Number(e.target.value) })} /></div>
        <div><label htmlFor="v-vol">Volume</label><input id="v-vol" type="range" min={0} max={1} step={0.1} defaultValue={prefs.volume ?? 1} onChange={(e) => save({ volume: Number(e.target.value) })} /></div>
        {!voices.length && <p className="small wide">This device has no {LANGUAGES[lang]} voice, so it may sound wrong. The text is always shown.</p>}
        <button className="button plain wide" onClick={test}>Test the voice</button>
      </>}
    </div>
  );
}
