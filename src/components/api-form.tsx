"use client";
import { useRouter } from "next/navigation";
import { createContext, useContext, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react";

const Errors = createContext<Record<string, string>>({});
type Props = {
  action: string; method?: "POST" | "PUT" | "DELETE"; submit: string; busy: string; children: ReactNode;
  /** Where to go after success. Without it, `done` is shown in place of the form. */
  goTo?: string; saved?: string; done?: (data: { ref?: string }) => ReactNode;
  /** Runs inside the tap itself, before anything is sent. */
  onStart?: () => void; onDone?: (data: object) => void;
};

/** Sends its fields to our API as JSON and puts each problem next to the field it belongs to. */
export function ApiForm({ action, method = "POST", submit, busy, children, goTo, saved, done, onStart, onDone }: Props) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<{ sending?: boolean; message?: string; fields?: Record<string, string>; data?: object }>({});
  if (state.data && done) return <div role="status">{done(state.data)}</div>;
  return (
    <Errors value={state.fields ?? {}}>
      <form ref={form} className="form" method="post" noValidate onSubmit={async (e) => {
        e.preventDefault();
        const values = Object.fromEntries(new FormData(e.currentTarget));
        onStart?.();
        setState({ sending: true });
        try {
          const res = await fetch(action, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
          const json = await res.json();
          if (!res.ok) {
            setState(json.error);
            const first = Object.keys(json.error.fields ?? {})[0];
            const el = first ? form.current?.elements.namedItem(first) : null;
            if (el instanceof HTMLElement) el.focus();
            return;
          }
          onDone?.(json.data);
          if (goTo) { router.push(json.data.next ?? goTo); router.refresh(); } else { setState({ data: json.data }); router.refresh(); }
        } catch {
          setState({ message: "We couldn't reach the server. Check your connection and try again; what you typed is still here." });
        }
      }}>
        {children}
        {state.data && saved && <p className="notice good" role="status">{saved}</p>}
        {state.message && <p className="notice bad" role="alert">{state.message}</p>}
        <div><button className="button" disabled={state.sending}>{state.sending ? busy : submit}</button></div>
      </form>
    </Errors>
  );
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; name: string; hint?: string; options?: { value: string; label: string }[]; area?: boolean };
export function Field({ label, name, hint, options, area, ...rest }: FieldProps) {
  const error = useContext(Errors)[name];
  const shared = {
    id: `f-${name}`, name, "aria-invalid": error ? true : undefined,
    "aria-describedby": [hint && `h-${name}`, error && `e-${name}`].filter(Boolean).join(" ") || undefined,
  };
  return (
    <div>
      <label htmlFor={shared.id}>{label}</label>
      {options ? <select {...shared} defaultValue={rest.defaultValue}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        : area ? <textarea {...shared} defaultValue={rest.defaultValue} />
        : <input {...shared} {...rest} />}
      {hint && <p id={`h-${name}`} className="small muted">{hint}</p>}
      {error && <p id={`e-${name}`} className="field-error">{error}</p>}
    </div>
  );
}
