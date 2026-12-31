"use client";
import { useEffect, useId, useRef, useState } from "react";

type Hit = { slug: string; name: string; place: string };
/** Text box with suggestions from our own destination list. Works as an ordinary text box if scripts fail. */
export function PlaceInput({ defaultValue }: { defaultValue?: string }) {
  const id = useId();
  const [text, setText] = useState(defaultValue ?? "");
  const [hits, setHits] = useState<Hit[]>([]);
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const typed = useRef(false);

  useEffect(() => {
    if (!typed.current || !text.trim()) { setHits([]); return; }
    const stop = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/v1/suggest?q=${encodeURIComponent(text)}`, { signal: stop.signal });
        if (r.ok) { setHits((await r.json()).data); setActive(-1); }
      } catch { /* suggestions are a convenience; typing still works */ }
    }, 120);
    return () => { clearTimeout(t); stop.abort(); };
  }, [text]);

  const pick = (h: Hit) => { typed.current = false; setText(h.name); setOpen(false); };
  const shown = open && hits.length > 0;
  return (
    <div className="combo">
      <label htmlFor={id}>Where to</label>
      <input id={id} name="q" value={text} placeholder="Anywhere" autoComplete="off" role="combobox"
        aria-expanded={shown} aria-controls={`${id}-list`} aria-autocomplete="list"
        aria-activedescendant={shown && active >= 0 ? `${id}-${active}` : undefined}
        onChange={(e) => { typed.current = true; setText(e.target.value); setOpen(true); }}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (!shown) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((active + 1) % hits.length); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((active <= 0 ? hits.length : active) - 1); }
          else if (e.key === "Enter" && active >= 0) { e.preventDefault(); pick(hits[active]); }
          else if (e.key === "Escape") setOpen(false);
        }} />
      <ul id={`${id}-list`} role="listbox" aria-label="Matching destinations" hidden={!shown}>
        {hits.map((h, i) => (
          <li key={h.slug} id={`${id}-${i}`} role="option" aria-selected={i === active} onMouseDown={(e) => { e.preventDefault(); pick(h); }}>
            {h.name}<span>{h.place}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
