import { z } from "zod";

export const THEMES = ["mountains", "beach", "heritage", "spiritual", "nature", "city", "adventure"] as const;
export const CATEGORIES = ["family", "honeymoon", "adventure", "international", "domestic", "spiritual", "weekend", "luxury", "budget", "group"] as const;
export const ENQUIRY_STATUSES = ["new", "contacted", "quoted", "closed"] as const;
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const text = (label: string, max: number) => z.string({ error: `Enter ${label}.` }).trim().min(1, `Enter ${label}.`).max(max, `Keep this under ${max} characters.`);
const email = z.string({ error: "Enter your email address." }).trim().toLowerCase().pipe(z.email("Enter an email address like name@example.com.").max(254));

export const registerInput = z.object({
  name: text("your name", 80),
  email,
  password: z.string({ error: "Choose a password." }).min(10, "Use at least 10 characters.").max(200, "Use fewer than 200 characters."),
});
export const loginInput = z.object({ email, password: z.string().min(1, "Enter your password.").max(200) });

export const enquiryInput = z.object({
  packageId: z.uuid().optional(),
  destination: z.string().max(60).optional(),
  name: text("your name", 80),
  email,
  phone: z.string({ error: "Enter your phone number." }).trim().regex(/^\+?[0-9 ()-]{8,20}$/, "Enter a phone number with 8 or more digits."),
  travellers: z.coerce.number("Enter a number.").int("Enter a whole number.").min(1, "At least 1 traveller.").max(50, "For more than 50 people, mention it in the message."),
  travelMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Pick a month.").or(z.literal("")).optional(),
  message: z.string().trim().max(2000, "Keep this under 2,000 characters.").default(""),
});

const lines = z.string().default("").transform((s) => s.split("\n").map((l) => l.trim()).filter(Boolean)).pipe(z.array(z.string().max(400)).max(60));
export const packageInput = z.object({
  title: text("a title", 120),
  slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use small letters, numbers and hyphens, like goa-long-weekend.").max(80),
  destinationSlug: text("a destination", 60),
  category: z.enum(CATEGORIES),
  days: z.coerce.number().int().min(1).max(60),
  nights: z.coerce.number().int().min(0).max(60),
  priceInr: z.coerce.number().int().min(1, "Enter the price in rupees.").max(100_000_000),
  summary: text("a short summary", 600),
  inclusions: lines, exclusions: lines, itinerary: lines,
  status: z.enum(["draft", "published"]),
}).refine((p) => p.nights <= p.days, { path: ["nights"], message: "Nights can't be more than days." });

/** Search values come from the address bar, so anything invalid is ignored, never an error. */
const num = (max: number) => z.coerce.number().int().min(1).max(max).optional().catch(undefined);
export const searchInput = z.object({
  q: z.string().trim().max(80).optional().catch(undefined),
  region: z.enum(["india", "international"]).optional().catch(undefined),
  theme: z.enum(THEMES).optional().catch(undefined),
  month: num(12),
  days: num(60),
  budget: num(10_000_000),
  sort: z.enum(["name", "price", "price-desc", "height"]).default("name").catch("name"),
  page: z.coerce.number().int().min(1).max(500).default(1).catch(1),
});
export type Search = z.infer<typeof searchInput>;
