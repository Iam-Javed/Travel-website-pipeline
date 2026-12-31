"use client";
import Link from "next/link";
import { ApiForm, Field } from "./api-form";

type Props = { user: { name: string; email: string } | null; packageId?: string; destination?: string; places?: { value: string; label: string }[] };
export function EnquiryForm({ user, packageId, destination, places }: Props) {
  return (
    <ApiForm action="/api/v1/enquiries" submit="Send enquiry" busy="Sending" done={({ ref }) => (
      <div className="notice good stack">
        <h3>Enquiry received</h3>
        <p>Your reference is <strong>{ref}</strong>. Write it down: you&apos;ll need it if you contact us.</p>
        <p>{user ? <>You can follow it in <Link href="/account">your account</Link>.</> : "Nothing has been booked or charged."}</p>
      </div>
    )}>
      {packageId && <input type="hidden" name="packageId" value={packageId} />}
      {places ? <Field label="Destination" name="destination" defaultValue={destination} options={[{ value: "", label: "Not decided yet" }, ...places]} />
        : destination && <input type="hidden" name="destination" value={destination} />}
      <Field label="Name" name="name" autoComplete="name" defaultValue={user?.name} />
      <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={user?.email} />
      <Field label="Phone" name="phone" type="tel" autoComplete="tel" />
      <div className="two">
        <Field label="Travellers" name="travellers" type="number" min={1} max={50} defaultValue={2} />
        <Field label="Month" name="travelMonth" type="month" placeholder="2027-04" />
      </div>
      <Field label="Anything we should know (optional)" name="message" area />
    </ApiForm>
  );
}
