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

const PERMS = ["enquiries", "packages", "destinations", "customers", "jaskai", "activity", "health"] as const;
/** Checkboxes arrive as perm-<name>: "on"; no box ticked means no rights. */
export const passwordInput = z.object({ password: z.string().min(1, "Enter your password.").max(200) });
const code = z.string({ error: "Enter the code." }).trim().min(6, "Enter the 6 digits from your app.").max(40);
export const codeInput = z.object({ code });
export const ownerInput = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{43}$/, "This link is incomplete.") });
export const teamInput = z.looseObject({ email, code }).transform((v) => ({
  email: v.email, code: v.code, permissions: PERMS.filter((p) => v[`perm-${p}`] === "on"),
}));
export const destinationInput = z.object({
  summary: text("a summary", 400),
  bestMonths: z.string().transform((s) => [...new Set(s.split(/[\s,]+/).filter(Boolean).map(Number))])
    .pipe(z.array(z.number().int().min(1).max(12), { error: "Use month numbers, like 10, 11, 12." }).min(1, "Give at least one month.")),
  budgetLow: z.coerce.number().int().min(1, "Enter a daily cost.").max(1_000_000),
  budgetHigh: z.coerce.number().int().min(1, "Enter a daily cost.").max(1_000_000),
  gettingThere: text("how to get there", 600),
  gettingAround: text("how to get around", 600),
  note: z.string().trim().max(600).default(""),
}).refine((d) => d.budgetHigh >= d.budgetLow, { path: ["budgetHigh"], message: "This can't be below the lower cost." });
export const vitalsInput = z.object({
  metric: z.enum(["LCP", "INP", "CLS", "FCP", "TTFB", "FPS", "LATE"]),
  value: z.number().min(0).max(600_000),
  page: z.string().regex(/^\/[a-z/[\]-]{0,60}$/),
  device: z.enum(["phone", "tablet", "computer"]),
});

export const LANGUAGES = { "en-IN": "English", "hi-IN": "हिन्दी", "ta-IN": "தமிழ்", "te-IN": "తెలుగు" } as const;
export type Lang = keyof typeof LANGUAGES;
const lang = z.enum(Object.keys(LANGUAGES) as [Lang, ...Lang[]]);
export const voiceInput = z.object({
  on: z.boolean().optional(), lang: lang.optional(),
  rate: z.number().min(0.7).max(1.4).optional(), volume: z.number().min(0).max(1).optional(), voice: z.string().max(120).optional(),
});
export type VoicePrefs = z.infer<typeof voiceInput>;
export const chatInput = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(2000) })).min(1).max(20)
    .refine((m) => m.at(-1)?.role === "user", "The last message must be a question."),
  page: z.string().max(120).regex(/^\/[^?#]*$/).catch("/"),
  lang: lang.default("en-IN"),
});
export const TOOLS = { search: "Search destinations", packages: "Read packages on sale", saved: "Read the customer's saved places and open trip", enquiries: "Read the customer's own enquiries" } as const;
export type Tool = keyof typeof TOOLS;
const tick = z.preprocess((v) => v === "on" || v === true, z.boolean());
export const jaskaiConfig = z.object({
  enabled: z.boolean(), voice: z.boolean(), autoGreet: z.boolean(),
  welcome: z.string(), rate: z.number(), languages: z.array(lang), model: z.enum(["jask-swift-4", "jask-prime-4"]),
  tools: z.array(z.enum(Object.keys(TOOLS) as [Tool, ...Tool[]])), retentionDays: z.number(), dailyLimit: z.number(),
});
export type JaskaiConfig = z.infer<typeof jaskaiConfig>;
export const JASKAI_DEFAULTS: JaskaiConfig = {
  enabled: true, voice: true, autoGreet: true,
  welcome: "Welcome! I'm JaskAi, your personal travel assistant. Where would you like to explore today? I can help you discover destinations, plan your days and work out a budget.",
  rate: 1, languages: ["en-IN", "hi-IN", "ta-IN", "te-IN"], model: "jask-swift-4",
  tools: ["search", "packages", "saved", "enquiries"], retentionDays: 0, dailyLimit: 40,
};
export const jaskaiInput = z.looseObject({
  enabled: tick, voice: tick, autoGreet: tick,
  welcome: text("a welcome message", 400),
  rate: z.coerce.number().min(0.7).max(1.4),
  model: z.enum(["jask-swift-4", "jask-prime-4"]),
  retentionDays: z.coerce.number().int().min(0).max(90),
  dailyLimit: z.coerce.number().int().min(1).max(500),
}).transform((v): JaskaiConfig => ({
  enabled: v.enabled, voice: v.voice, autoGreet: v.autoGreet, welcome: v.welcome, rate: v.rate, model: v.model,
  retentionDays: v.retentionDays, dailyLimit: v.dailyLimit,
  languages: (Object.keys(LANGUAGES) as Lang[]).filter((l) => l === "en-IN" || v[`lang-${l}`] === "on"),
  tools: (Object.keys(TOOLS) as Tool[]).filter((t) => v[`tool-${t}`] === "on"),
}));

export type Card = { slug: string; name: string; place: string; from: number; days: number };
export type JaskaiSession = {
  name: string; welcome: string; connected: boolean; prefs: VoicePrefs;
  voice: boolean; autoGreet: boolean; rate: number; languages: Lang[];
};

const tripDays = z.array(z.object({ items: z.array(z.object({ text: z.string().trim().min(1).max(300), cost: z.number().int().min(0).max(10_000_000) })).max(20) })).min(1, "A trip needs at least one day.").max(60);
export type TripDay = z.infer<typeof tripDays>[number];
export const tripNew = z.object({
  destination: z.string().max(60).optional(),
  describe: z.string().trim().min(8, "Say a little more, like where, how long or what budget.").max(600).optional(),
}).refine((t) => t.destination || t.describe, { path: ["describe"], message: "Describe the trip you want." });
export const tripSave = z.object({
  title: text("a name for the trip", 120), startDate: z.iso.date("Pick a date.").nullable(),
  travellers: z.number().int().min(1, "At least 1.").max(50), budget: z.number().int().min(1).max(100_000_000).nullable(),
  days: tripDays, notes: z.string().max(3000), version: z.number().int(),
});
export const tripAsk = z.object({ request: z.string().trim().min(3, "Say what to change.").max(500), days: tripDays });
/** What JaskAi must return for a changed plan. Anything else is refused. */
export const tripAnswer = z.object({ days: tripDays, summary: z.string().max(600).default("") });

export const emailOnly = z.object({ email });
export const tokenInput = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{43}$/, "This link is incomplete.") });
const newPassword = registerInput.shape.password;
export const resetInput = tokenInput.extend({ password: newPassword });
export const profileInput = z.object({ name: text("your name", 80) });
export const changePassword = passwordInput.extend({ next: newPassword });
export const travellerInput = z.object({ name: text("their name", 80), ageGroup: z.enum(["adult", "child", "senior"]), needs: z.string().trim().max(300).default("") });
export const quoteInput = z.object({
  total: z.coerce.number("Enter the total in rupees.").int().min(1, "Enter the total in rupees.").max(100_000_000),
  details: text("what the price includes", 4000), validUntil: z.iso.date("Pick a date."),
});

export const packageSearch = z.object({
  category: z.enum(CATEGORIES).optional().catch(undefined), max: num(100_000_000), days: num(60),
  sort: z.enum(["price", "price-desc", "days"]).default("price").catch("price"),
});
export const sightSearch = z.object({
  q: z.string().trim().max(80).optional().catch(undefined), theme: z.enum(THEMES).optional().catch(undefined),
  region: z.enum(["india", "international"]).optional().catch(undefined),
});
export const savedSearchInput = z.object({ filters: searchInput.omit({ page: true }) });

export const CABINS = ["Economy", "Premium economy", "Business", "First"] as const;
const place80 = z.string().trim().max(80).optional();
const dayText = z.iso.date("Pick a date.").or(z.literal("")).optional();
export const requestInput = enquiryInput.extend({
  kind: z.enum(["trip", "flight", "stay"]).default("trip"),
  from: place80, to: place80, depart: dayText, until: dayText, cabin: z.enum(CABINS).optional(), rooms: z.coerce.number().int().min(1).max(20).optional(),
}).superRefine((v, c) => {
  const need = (k: "from" | "to" | "depart" | "until", message: string) => { if (!v[k]) c.addIssue({ code: "custom", path: [k], message }); };
  if (v.kind === "flight") { need("from", "Enter where you fly from."); need("to", "Enter where you fly to."); need("depart", "Pick a date."); }
  if (v.kind === "stay") { need("to", "Enter where you want to stay."); need("depart", "Pick a date."); need("until", "Pick a date."); }
  // Today in India, where most travellers here are.
  const today = new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10);
  if (v.kind !== "trip" && v.depart && v.depart < today) c.addIssue({ code: "custom", path: ["depart"], message: "Pick today or a later date." });
  if (v.kind !== "trip" && v.depart && v.until && (v.until < v.depart || (v.kind === "stay" && v.until === v.depart))) c.addIssue({ code: "custom", path: ["until"], message: "This must be later." });
});
export type RequestDetails = { from?: string; to?: string; depart?: string; until?: string; cabin?: string; rooms?: number };
const soft = z.string().trim().max(80).optional().catch(undefined), softDay = z.iso.date().optional().catch(undefined);
/** From the address bar: anything odd is ignored. */
export const requestStart = z.object({ from: soft, to: soft, depart: softDay, until: softDay, cabin: z.enum(CABINS).optional().catch(undefined), rooms: num(20) });
