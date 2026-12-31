"use client";
import Link from "next/link";
import { CABINS, type RequestDetails } from "@/lib/schemas";
import { ApiForm, Field } from "./api-form";
export function RequestForm({ kind, start, user }: { kind: "flight" | "stay"; start: RequestDetails; user: { name: string; email: string } | null }) {
  const flight = kind === "flight";
  return (
    <ApiForm action="/api/v1/enquiries" submit="Ask for a quote" busy="Sending" done={({ ref }) => (
      <div className="notice good stack"><h2>Request received</h2><p>Your reference is <strong>{ref}</strong>. A person will send you a written quote. Nothing has been booked or charged.</p>{user && <p><Link href="/account">Follow it in your account</Link></p>}</div>)}>
      <input type="hidden" name="kind" value={kind} />
      {flight ? <div className="two"><Field label="From" name="from" defaultValue={start.from} /><Field label="To" name="to" defaultValue={start.to} /></div> : <Field label="Where" name="to" defaultValue={start.to} />}
      <div className="two"><Field label={flight ? "Leave on" : "Check in"} name="depart" type="date" defaultValue={start.depart} /><Field label={flight ? "Return (optional)" : "Check out"} name="until" type="date" defaultValue={start.until} /></div>
      <div className="two">{flight ? <Field label="Cabin" name="cabin" defaultValue={start.cabin} options={CABINS.map((c) => ({ value: c, label: c }))} /> : <Field label="Rooms" name="rooms" type="number" min={1} max={20} defaultValue={start.rooms ?? 1} />}<Field label="Travellers" name="travellers" type="number" min={1} max={50} defaultValue={2} /></div>
      <Field label="Name" name="name" autoComplete="name" defaultValue={user?.name} />
      <div className="two"><Field label="Email" name="email" type="email" autoComplete="email" defaultValue={user?.email} /><Field label="Phone" name="phone" type="tel" autoComplete="tel" /></div>
      <Field label={flight ? "Times, airline or baggage you prefer (optional)" : "Kind of place, area or budget you prefer (optional)"} name="message" area />
    </ApiForm>
  );
}
