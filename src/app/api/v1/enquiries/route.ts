import { randomInt } from "node:crypto";
import { ApiError, body, clientIp, rateLimit, route } from "@/lib/api";
import { currentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { requestText } from "@/lib/format";
import { sendLater, site, tellOwner } from "@/lib/mail";
import { requestInput, type RequestDetails } from "@/lib/schemas";

// No 0/O or 1/I, so a reference can be read out over the phone.
const LETTERS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const newRef = () => "LT-" + Array.from({ length: 7 }, () => LETTERS[randomInt(LETTERS.length)]).join("");

export const POST = route(async (req) => {
  await rateLimit(`enquiry:${clientIp(req)}`, 20, 60);
  const i = await body(req, requestInput);
  let destination = i.destination || null;
  if (i.packageId) {
    const [p] = await query<{ destination_slug: string }>("SELECT destination_slug FROM packages WHERE id = $1 AND status = 'published'", [i.packageId]);
    if (!p) throw new ApiError(404, "That package is no longer on sale.");
    destination = p.destination_slug;
  } else if (destination && !(await query("SELECT 1 FROM destinations WHERE slug = $1", [destination])).length) {
    throw new ApiError(422, "Pick a destination from the list.", { destination: "Pick one from the list." });
  }
  const details: RequestDetails = i.kind === "trip" ? {} : Object.fromEntries(Object.entries({ from: i.from, to: i.to, depart: i.depart, until: i.until, cabin: i.kind === "flight" ? i.cabin : undefined, rooms: i.kind === "stay" ? i.rooms ?? 1 : undefined }).filter(([, v]) => v));
  const user = await currentUser();
  const ref = newRef();
  await query(
    `INSERT INTO enquiries(ref, user_id, package_id, destination_slug, name, email, phone, travellers, travel_month, message, kind, details)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [ref, user?.id ?? null, i.packageId ?? null, destination, i.name, i.email, i.phone, i.travellers, i.travelMonth || null, i.message, i.kind, JSON.stringify(details)]);
  sendLater(i.email, `We have your enquiry ${ref}`, `Hi ${i.name},\n\nThank you. We have your enquiry, and your reference is ${ref}. You'll get a written quote. Nothing has been booked or charged.`);
  tellOwner(`New enquiry ${ref}`, `${requestText(i.kind, details) ?? destination ?? "Not decided"}, ${i.travellers} travelling. See it at ${site()}/admin/enquiries`);
  return { ref };
});
