// Runs the built site with an in-memory PostgreSQL and uses it the way a browser would.
// Build first: npm run build
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { SMTPServer } from "smtp-server";
import { codeAt, nowStep } from "../src/lib/mfa.ts";
import { draftFrom } from "../src/lib/trips.ts";
import { find, understand } from "../src/lib/understand.ts";
import places from "../content/destinations.json" with { type: "json" };

const PORT = 3177, BASE = `http://localhost:${PORT}`;
const dir = path.join(mkdtempSync(path.join(tmpdir(), "lt-")), "pg");
const env = { ...process.env, DATABASE_URL: "", ALLOW_EMBEDDED_DB: "1", EMBEDDED_DB_DIR: dir, APP_ORIGIN: BASE,
  APP_SECRET: "test-only-secret-test-only-secret-00", OWNER_EMAIL: "boss@example.com", JASKAI_URL: "http://localhost:3178", JASKAI_TOKEN: "jsk_test",
  SMTP_URL: "smtp://localhost:3179?ignoreTLS=true", MAIL_FROM: "site@example.com" };
let server: ChildProcess;

// Stands in for JaskAi: records what it was sent and answers as told.
type Sent = { auth?: string; body: { model: string; messages: { role: string; content: string }[] } };
const sent: Sent[] = [];
let reply: { status: number; text: string } = { status: 200, text: "Try Hampi for three quiet days." };
let jask: Server;

const inbox: string[] = [];
const post = new SMTPServer({ authOptional: true, disabledCommands: ["STARTTLS", "AUTH"], onData(stream, _s, done) {
  let t = "";
  stream.on("data", (c) => (t += c)).on("end", () => { inbox.push(t.replace(/=\r\n/g, "").replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))); done(); });
} });
/** Waits for the newest mail to someone about something. */
async function mail(to: string, about: string) {
  for (let i = 0; i < 40; i++) {
    const m = inbox.findLast((x) => x.includes(`To: ${to}`) && x.includes(about));
    if (m) return m;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`no mail to ${to} about ${about}. Got: ${inbox.map((m) => m.match(/^(To|Subject): .*/gm)).join(" | ")}`);
}

async function start() {
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { env, stdio: ["ignore", "ignore", process.env.SHOW_SERVER ? "inherit" : "ignore"] });
  for (let i = 0; i < 120; i++) {
    if (await fetch(`${BASE}/api/health`).then((r) => r.ok, () => false)) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("the site did not start");
}
const stop = () => new Promise<void>((ok) => { server.once("exit", () => ok()); server.kill("SIGTERM"); });
before(async () => {
  jask = createServer((q, r) => {
    let b = "";
    q.on("data", (c) => (b += c)).on("end", () => {
      sent.push({ auth: q.headers.authorization, body: JSON.parse(b) });
      r.writeHead(reply.status, { "Content-Type": "application/json" }).end(JSON.stringify({ choices: [{ message: { content: reply.text } }] }));
    });
  }).listen(3178);
  post.listen(3179);
  await start();
});
after(async () => { jask.close(); post.close(); await stop(); });

type Opts = { cookie?: string; origin?: string | null };
async function call(method: string, url: string, body?: unknown, { cookie, origin = BASE }: Opts = {}) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (origin) headers.Origin = origin;
  if (cookie) headers.Cookie = cookie;
  const r = await fetch(BASE + url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), redirect: "manual" });
  return { status: r.status, json: await r.json().catch(() => null), cookie: r.headers.get("set-cookie")?.split(";")[0] };
}
type Place = { name: string; best_months: number[]; themes: string[]; region: string; budget_low: number; ideal_days: number; elevation_m: number };
async function all(q: string): Promise<Place[]> {
  const out: Place[] = [];
  for (let page = 1; ; page++) {
    const { data } = (await call("GET", `/api/v1/destinations?${q}&page=${page}`)).json;
    out.push(...data.items);
    if (page >= data.pages) { assert.equal(out.length, data.total); return out; }
  }
}
const enquiry = { name: "Asha", email: "asha@example.com", phone: "+91 98765 43210", travellers: "2", travelMonth: "2027-04", message: "" };

test("every search filter changes the results, and only matching places come back", async () => {
  const every = await all("");
  assert.equal(every.length, 22);
  const check = async (q: string, keep: (p: Place) => boolean) => {
    const got = (await all(q)).map((p) => p.name).sort(), want = every.filter(keep).map((p) => p.name).sort();
    assert.deepEqual(got, want, q);
    assert.ok(got.length > 0 && got.length < every.length, `${q} should narrow the list`);
  };
  await check("month=7", (p) => p.best_months.includes(7));
  await check("theme=beach", (p) => p.themes.includes("beach"));
  await check("region=international", (p) => p.region === "international");
  await check("budget=10000", (p) => p.budget_low * p.ideal_days <= 10000);
  await check("budget=20000&days=5", (p) => p.budget_low * 5 <= 20000);
  await check("month=1&theme=mountains&region=india", (p) => p.best_months.includes(1) && p.themes.includes("mountains") && p.region === "india");
  const heights = (await all("sort=height")).map((p) => p.elevation_m);
  assert.deepEqual(heights, [...heights].sort((a, b) => b - a));
});

test("search text is matched literally, in any script, and bad values are ignored", async () => {
  assert.deepEqual((await all(`q=${encodeURIComponent("आगरा")}`)).map((p) => p.name), ["Agra"]);
  assert.deepEqual((await all(`q=${encodeURIComponent("புதுச்சேரி")}`)).map((p) => p.name), ["Puducherry"]);
  assert.equal((await all("q=%25")).length, 0);
  assert.equal((await all(`q=${encodeURIComponent("' OR 1=1 --")}`)).length, 0);
  assert.equal((await all("month=99&theme=nope&budget=-4")).length, 22);
});

test("pages load, unknown ones are 404, and admin pages are hidden", async () => {
  for (const p of ["/", "/destinations", "/destinations?budget=1", "/destinations/shimla", "/destinations/munnar", "/packages", "/packages/agra-6-days", "/enquiry", "/login", "/register", "/forgot", "/reset", "/verify", "/compare?a=goa&b=ooty", "/attractions?q=fort", "/packages?category=domestic", "/packages?max=1", "/flights", "/flights?from=Chennai&to=Dubai&depart=2099-01-01", "/flights?depart=junk&cabin=nope", "/stays", "/stays?to=Goa"])
    assert.equal((await fetch(BASE + p)).status, 200, p);
  for (const p of ["/nope", "/destinations/nope", "/packages/nope", "/admin", "/admin/packages", "/admin/activity"])
    assert.equal((await fetch(BASE + p)).status, 404, p);
  assert.equal((await fetch(BASE + "/account", { redirect: "manual" })).status, 307);
});

test("requests from other sites are refused", async () => {
  assert.equal((await call("POST", "/api/v1/enquiries", enquiry, { origin: "https://evil.example" })).status, 403);
  assert.equal((await call("POST", "/api/v1/enquiries", enquiry, { origin: null })).status, 403);
});

test("an enquiry is stored, and mistakes are named field by field", async () => {
  const ok = await call("POST", "/api/v1/enquiries", { ...enquiry, destination: "leh" });
  assert.equal(ok.status, 200);
  assert.match(ok.json.data.ref, /^LT-[2-9A-HJ-NP-Z]{7}$/);
  const bad = await call("POST", "/api/v1/enquiries", { ...enquiry, email: "x", phone: "12", travellers: "0" });
  assert.equal(bad.status, 422);
  assert.deepEqual(Object.keys(bad.json.error.fields).sort(), ["email", "phone", "travellers"]);
  assert.equal((await call("POST", "/api/v1/enquiries", { ...enquiry, destination: "atlantis" })).status, 422);
});

test("flight and stay requests are checked, stored as asked, and shown to the person and to staff", async () => {
  const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const who = { name: "Asha Rao", email: "asha.f@example.com", phone: "9876543210", travellers: "2" };
  const flight = { ...who, kind: "flight", from: "Chennai", to: "Dubai", depart: day(20), until: day(27), cabin: "Business" };
  const me = await call("POST", "/api/v1/auth/register", { name: "Asha", email: "asha.f@example.com", password: "long enough pw" });
  const ok = await call("POST", "/api/v1/enquiries", flight, { cookie: me.cookie });
  assert.equal(ok.status, 200, JSON.stringify(ok.json));
  assert.equal((await call("POST", "/api/v1/enquiries", { ...who, kind: "stay", to: "Goa", depart: day(20), until: day(22), rooms: "2" }, { cookie: me.cookie })).status, 200);
  const own = (await page("/account", me.cookie!)).html;
  assert.ok(own.includes("Chennai") && own.includes("Dubai") && own.includes("Goa"));
  for (const bad of [{ ...flight, from: "" }, { ...flight, depart: day(-3) }, { ...flight, until: day(10) }, { ...flight, to: "" }, { ...who, kind: "stay", to: "Goa", depart: day(5), until: "" }])
    assert.equal((await call("POST", "/api/v1/enquiries", bad)).status, 422, JSON.stringify(bad));
  assert.ok(!/₹|Rs/.test((await page("/flights?from=Chennai&to=Dubai", "")).html.replace(/<script[\s\S]*?<\/script>/g, "")), "no invented fares");
});

test("speed reports take only known measures", async () => {
  const v = (metric: string, value: number) => call("POST", "/api/v1/vitals", { metric, value, page: "/", device: "phone" });
  for (const [m, n] of [["FPS", 89.6], ["LATE", 1.2], ["INP", 40]] as const) assert.ok((await v(m, n)).status < 300, m);
  assert.ok((await v("NOPE", 1)).status >= 400);
});

test("accounts: register, sign in, save, see only your own things, sign out", async () => {
  const a = await call("POST", "/api/v1/auth/register", { name: "Asha", email: " Asha@Example.com ", password: "long enough pw" });
  assert.equal(a.status, 200);
  const cookie = a.cookie!;
  assert.equal((await call("POST", "/api/v1/auth/register", { name: "B", email: "asha@example.com", password: "long enough pw" })).status, 409);
  assert.equal((await call("POST", "/api/v1/auth/login", { email: "asha@example.com", password: "wrong" })).status, 401);
  assert.equal((await call("POST", "/api/v1/auth/login", { email: "asha@example.com", password: "long enough pw" })).status, 200);

  assert.equal((await call("PUT", "/api/v1/saved/hampi")).status, 401);
  assert.equal((await call("PUT", "/api/v1/saved/nope", undefined, { cookie })).status, 404);
  assert.equal((await call("PUT", "/api/v1/saved/hampi", undefined, { cookie })).status, 200);
  const mine = (await call("POST", "/api/v1/enquiries", { ...enquiry, destination: "goa" }, { cookie })).json.data.ref;

  const account = async (c: string) => (await fetch(`${BASE}/account`, { headers: { Cookie: c } })).text();
  const page = await account(cookie);
  assert.ok(page.includes(mine) && page.includes("/destinations/hampi"));

  const other = (await call("POST", "/api/v1/auth/register", { name: "Ravi", email: "ravi@example.com", password: "long enough pw" })).cookie!;
  assert.ok(!(await account(other)).includes(mine));

  await call("POST", "/api/v1/auth/logout", undefined, { cookie });
  assert.equal((await call("PUT", "/api/v1/saved/goa", undefined, { cookie })).status, 401);
});

test("password guessing is slowed down", async () => {
  const codes: number[] = [];
  for (let i = 0; i < 10; i++) codes.push((await call("POST", "/api/v1/auth/login", { email: "target@example.com", password: "guess" + i })).status);
  assert.deepEqual(codes, [...Array(8).fill(401), 429, 429]);
});


const register = async (name: string) =>
  (await call("POST", "/api/v1/auth/register", { name, email: `${name.toLowerCase()}@example.com`, password: "long enough pw" })).cookie!;
/** Runs a server command. The embedded database allows one process at a time, so the site pauses for it. */
async function owner(cmd: string) {
  await stop();
  const out = await new Promise<string>((ok) => {
    let t = "";
    const p = spawn(process.execPath, ["--import", "tsx", "scripts/owner.ts", cmd], { env });
    p.stdout.on("data", (c) => (t += c)); p.stderr.on("data", (c) => (t += c)); p.once("close", () => ok(t));
  });
  await start();
  return out;
}
const page = async (url: string, cookie: string) => { const r = await fetch(BASE + url, { headers: { Cookie: cookie }, redirect: "manual" }); return { status: r.status, to: r.headers.get("location"), html: await r.text() }; };
/** Codes work once, so each use takes the next allowed time step. */
const lastStep = new Map<string, number>();
async function freshCode(secret: string) {
  let step = Math.max(nowStep() - 1, (lastStep.get(secret) ?? 0) + 1);
  while (step > nowStep() + 1) await new Promise((r) => setTimeout(r, 1000));
  lastStep.set(secret, step);
  return codeAt(secret, step);
}
async function secondStep(cookie: string) {
  assert.equal((await call("POST", "/api/v1/security/setup", { password: "wrong" }, { cookie })).status, 401);
  const { secret } = (await call("POST", "/api/v1/security/setup", { password: "long enough pw" }, { cookie })).json.data;
  assert.equal((await call("POST", "/api/v1/security/verify", { code: "000000" }, { cookie })).status, 401);
  const on = await call("POST", "/api/v1/security/verify", { code: await freshCode(secret) }, { cookie });
  assert.equal(on.status, 200);
  assert.equal(on.json.data.codes.length, 8);
  return { secret, cookie: on.cookie!, codes: on.json.data.codes as string[] };
}

test("email: confirm an address, reset a password, and give nothing away", async () => {
  const c = await register("Priya");
  const token = (await mail("priya@example.com", "Confirm")).match(/verify#([\w-]{43})/)![1];
  assert.equal((await call("POST", "/api/v1/auth/reset", { token, password: "another good pw" })).status, 403, "a confirm link can't reset a password");
  assert.equal((await call("POST", "/api/v1/auth/verify", { token })).status, 200);
  assert.equal((await call("POST", "/api/v1/auth/verify", { token })).status, 403, "once only");
  assert.ok((await page("/account/settings", c)).html.includes("confirmed"));

  const before = inbox.length;
  const known = await call("POST", "/api/v1/auth/forgot", { email: "priya@example.com" }), unknown = await call("POST", "/api/v1/auth/forgot", { email: "nobody@example.com" });
  assert.deepEqual([known.status, known.json], [unknown.status, unknown.json]);
  const reset = (await mail("priya@example.com", "Reset")).match(/reset#([\w-]{43})/)![1];
  assert.equal(inbox.length, before + 1);
  assert.equal((await call("POST", "/api/v1/auth/reset", { token: reset, password: "short" })).status, 422);
  assert.equal((await call("POST", "/api/v1/auth/reset", { token: reset, password: "another good pw" })).status, 200, "a typing mistake doesn't use up the link");
  assert.equal((await call("POST", "/api/v1/auth/reset", { token: reset, password: "third good pw" })).status, 403);
  assert.equal((await page("/account", c)).to, "/login", "signed out everywhere");
  assert.equal((await call("POST", "/api/v1/auth/login", { email: "priya@example.com", password: "long enough pw" })).status, 401);
  assert.equal((await call("POST", "/api/v1/auth/login", { email: "priya@example.com", password: "another good pw" })).status, 200);
});

test("packages, attractions and saved searches", async () => {
  const packs = async (q: string) => (await call("GET", `/api/v1/packages?${q}`)).json.data.map((p: { slug: string }) => p.slug);
  assert.deepEqual(await packs(""), ["agra-6-days", "london-7-days", "sydney-6-days"]);
  assert.deepEqual(await packs("category=international&sort=price-desc"), ["sydney-6-days", "london-7-days"]);
  assert.deepEqual(await packs("max=200000&days=6"), ["agra-6-days"]);
  assert.equal((await packs("category=nope&max=-1")).length, 3);

  const sights = async (q: string) => (await call("GET", `/api/v1/attractions?${q}`)).json.data as { name: string; slug: string }[];
  assert.equal((await sights("")).length, 66);
  assert.deepEqual((await sights("q=vittala")).map((x) => [x.name, x.slug]), [["Vittala Temple", "hampi"]]);
  assert.deepEqual([...new Set((await sights("q=kerala")).map((x) => x.slug))], ["kochi", "munnar"]);
  assert.equal((await sights("q=%25")).length, 0);

  const c = await register("Sana"), nosy = await register("Noor");
  assert.equal((await call("POST", "/api/v1/me/searches", { filters: {} }, { cookie: c })).status, 422);
  for (let i = 0; i < 2; i++) assert.equal((await call("POST", "/api/v1/me/searches", { filters: { theme: "beach", month: 1, evil: "<script>" } }, { cookie: c })).status, 200);
  const html = (await page("/account", c)).html;
  assert.ok(html.includes("Beach, January") && html.includes("/destinations?theme=beach&amp;month=1") && !html.includes("evil"));
  const id = html.match(/me\\?\/searches\\?\/([0-9a-f-]{36})/)![1];
  await call("DELETE", `/api/v1/me/searches/${id}`, undefined, { cookie: nosy });
  assert.ok((await page("/account", c)).html.includes("Beach, January"));
  await call("DELETE", `/api/v1/me/searches/${id}`, undefined, { cookie: c });
  assert.ok(!(await page("/account", c)).html.includes("Beach, January"));
});

test("trips: drafted from plain words, edited, private, and safe against old tabs", async () => {
  const c = await register("Tara"), nosy = await register("Nosy");
  assert.equal((await call("POST", "/api/v1/trips", { destination: "goa" })).status, 401);
  assert.equal((await call("POST", "/api/v1/trips", { describe: "a trip to the moon base" }, { cookie: c })).status, 422);
  const made = await call("POST", "/api/v1/trips", { describe: "I want to travel from Chennai to Kashmir for seven days with my family. My budget is ₹80,000." }, { cookie: c });
  assert.equal(made.status, 200);
  const url: string = made.json.data.next, id = url.split("/")[2], api = `/api/v1/trips/${id}`;
  const html = (await page(url, c)).html;
  assert.ok(html.includes("Srinagar, 7 days") && html.includes("counted a family as 4") && html.includes("looks short"));
  assert.equal((await page(url, nosy)).status, 404);

  const plan = { title: "Kashmir", startDate: "2027-05-01", travellers: 4, budget: 80000, notes: "", version: 1, days: [{ items: [{ text: "Houseboat", cost: 4000 }] }, { items: [] }] };
  assert.equal((await call("PUT", api, plan, { cookie: nosy })).status, 404);
  assert.equal((await call("PUT", api, plan, { cookie: c })).json.data.version, 2);
  assert.equal((await call("PUT", api, { ...plan, title: "Old tab" }, { cookie: c })).status, 409);
  assert.equal((await call("PUT", api, { ...plan, version: 2, days: [] }, { cookie: c })).status, 422);

  reply = { status: 200, text: 'Sure! {"days":[{"items":[{"text":"Houseboat","cost":4000},{"text":"Shikara ride","cost":999}]}],"summary":"Shorter and easier."}' };
  const r = await call("POST", api, { request: "make it one easy day", days: plan.days }, { cookie: c });
  assert.deepEqual(r.json.data.days, [{ items: [{ text: "Houseboat", cost: 4000 }, { text: "Shikara ride", cost: 0 }] }], "an invented price is dropped");
  assert.ok((await page(url, c)).html.includes("Kashmir"), "nothing saved until accepted");
  reply = { status: 200, text: "I changed it for you!" };
  assert.equal((await call("POST", api, { request: "again please", days: plan.days }, { cookie: c })).status, 502);
  assert.equal((await call("POST", api, { request: "again please", days: plan.days }, { cookie: nosy })).status, 404);
  reply = { status: 200, text: "Try Hampi for three quiet days." };
  await call("DELETE", api, undefined, { cookie: nosy });
  assert.equal((await page(url, c)).status, 200);
  await call("DELETE", api, undefined, { cookie: c });
  assert.equal((await page(url, c)).status, 404);
});

test("account: change password, travellers, download and delete", async () => {
  const c = await register("Dev"), nosy = await register("Nell");
  assert.equal((await call("POST", "/api/v1/me/travellers", { name: "Amma", ageGroup: "senior", needs: "Vegetarian" }, { cookie: c })).status, 200);
  const { ref } = (await call("POST", "/api/v1/enquiries", { ...enquiry, destination: "ooty" }, { cookie: c })).json.data;
  await call("POST", "/api/v1/trips", { destination: "ooty" }, { cookie: c });
  const data = JSON.stringify((await call("GET", "/api/v1/me", undefined, { cookie: c })).json.data);
  for (const x of ["Amma", ref, "Ooty, 3 days", "dev@example.com"]) assert.ok(data.includes(x), x);
  assert.ok(!data.includes("scrypt") && !JSON.stringify((await call("GET", "/api/v1/me", undefined, { cookie: nosy })).json).includes(ref));

  assert.equal((await call("PUT", "/api/v1/me/password", { password: "wrong", next: "brand new pw 1" }, { cookie: c })).status, 401);
  const changed = await call("PUT", "/api/v1/me/password", { password: "long enough pw", next: "brand new pw 1" }, { cookie: c });
  assert.equal(changed.status, 200);
  assert.equal((await page("/account", c)).to, "/login");
  assert.equal((await call("DELETE", "/api/v1/me", { password: "wrong" }, { cookie: changed.cookie })).status, 401);
  assert.equal((await call("DELETE", "/api/v1/me", { password: "brand new pw 1" }, { cookie: changed.cookie })).status, 200);
  assert.equal((await call("POST", "/api/v1/auth/login", { email: "dev@example.com", password: "brand new pw 1" })).status, 401);
});

test("authenticator codes follow the published standard", () => {
  // RFC 6238 appendix B, SHA-1, secret "12345678901234567890", last six digits.
  const s = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
  for (const [t, code] of [[59, "287082"], [1111111109, "081804"], [1234567890, "005924"], [2000000000, "279037"]] as const)
    assert.equal(codeAt(s, Math.floor(t / 30)), code);
});

test("the owner: needs the mailed link, that exact account and two-step sign-in, and is made once", async (t) => {
  const boss = await register("Boss"), rival = await register("Rival"), helper = await register("Helper");
  const claim = (token: string, cookie?: string) => call("POST", "/api/v1/owner", { token }, { cookie });
  const link = await owner("invite");
  const token = link.match(/owner#([\w-]{43})/)![1];
  let b: Awaited<ReturnType<typeof secondStep>>;
  const pack = { title: "Goa long weekend", slug: "goa-long-weekend", destinationSlug: "goa", category: "weekend", days: "3", nights: "2", priceInr: "18000", summary: "Three days by the sea.", inclusions: "Hotel\n\nBreakfast", exclusions: "", itinerary: "Arrive\nBeach\nLeave", status: "draft" };

  await t.test("claims that must fail", async () => {
    assert.equal((await claim(token)).status, 401, "not signed in");
    assert.equal((await claim(token, boss)).status, 403, "no two-step sign-in");
    const r = await secondStep(rival);
    assert.equal((await claim(token, r.cookie)).status, 403, "right link, wrong account");
    b = await secondStep(boss);
    assert.equal((await claim("A".repeat(43), b.cookie)).status, 403, "right account, wrong link");
    assert.equal((await page("/admin", b.cookie)).status, 404, "still a customer");
    // Sending a role along with a sign-up changes nothing.
    const sneaky = await call("POST", "/api/v1/auth/register", { name: "S", email: "sneaky@example.com", password: "long enough pw", role: "super_admin", permissions: ["enquiries"] });
    assert.equal((await page("/admin", sneaky.cookie!)).status, 404);
  });

  await t.test("the real claim works once", async () => {
    assert.equal((await claim(token, b.cookie)).status, 200);
    assert.equal((await claim(token, b.cookie)).status, 403);
    assert.match(await owner("invite"), /already an owner/);
    for (const p of ["", "/enquiries", "/packages", "/packages/new", "/destinations", "/destinations/goa", "/customers", "/team", "/jaskai", "/health", "/activity"])
      assert.equal((await page("/admin" + p, b.cookie)).status, 200, p);
  });

  await t.test("a password alone is not enough", async () => {
    const half = await call("POST", "/api/v1/auth/login", { email: "boss@example.com", password: "long enough pw" });
    assert.equal(half.json.data.next, "/security");
    assert.equal((await page("/admin", half.cookie!)).to, "/security");
    assert.equal((await page("/account", half.cookie!)).to, "/security");
    assert.equal((await call("PUT", "/api/v1/admin/packages/new", pack, { cookie: half.cookie })).status, 403);
    assert.equal((await call("GET", "/api/v1/jaskai", undefined, { cookie: half.cookie })).status, 403);
    // A recovery code works, and only once.
    assert.equal((await call("POST", "/api/v1/security/verify", { code: b.codes[0] }, { cookie: half.cookie })).status, 200);
    const again = await call("POST", "/api/v1/auth/login", { email: "boss@example.com", password: "long enough pw" });
    assert.equal((await call("POST", "/api/v1/security/verify", { code: b.codes[0] }, { cookie: again.cookie })).status, 401);
  });

  await t.test("administrators get only what the owner gives, confirmed by a code", async () => {
    const give = { email: "helper@example.com", "perm-packages": "on" };
    assert.equal((await call("PUT", "/api/v1/admin/team", { ...give, code: "000000" }, { cookie: b.cookie })).status, 401);
    const code = await freshCode(b.secret);
    assert.equal((await call("PUT", "/api/v1/admin/team", { ...give, code }, { cookie: b.cookie })).status, 200);
    assert.equal((await call("PUT", "/api/v1/admin/team", { ...give, code }, { cookie: b.cookie })).status, 401, "a code can't be used twice");
    assert.equal((await page("/account", helper)).to, "/login", "the old session ended");

    const h = (await call("POST", "/api/v1/auth/login", { email: "helper@example.com", password: "long enough pw" })).cookie!;
    assert.equal((await page("/admin", h)).to, "/security");
    const { cookie } = await secondStep(h);
    assert.equal((await page("/admin/packages", cookie)).status, 200);
    for (const p of ["enquiries", "destinations", "customers", "team", "jaskai", "health", "activity"]) assert.equal((await page(`/admin/${p}`, cookie)).status, 404, p);
    assert.equal((await call("PUT", "/api/v1/admin/team", { email: "boss@example.com", code: "000000" }, { cookie })).status, 403);
    assert.equal((await call("PUT", "/api/v1/admin/jaskai", {}, { cookie })).status, 403);

    const made = await call("PUT", "/api/v1/admin/packages/new", pack, { cookie });
    assert.equal(made.status, 200);
    assert.equal((await fetch(`${BASE}/packages/goa-long-weekend`)).status, 404);
    assert.equal((await call("PUT", `/api/v1/admin/packages/${made.json.data.id}`, { ...pack, status: "published" }, { cookie })).status, 200);
    const html = await (await fetch(`${BASE}/packages/goa-long-weekend`)).text();
    assert.ok(html.includes("Breakfast") && html.includes("18,000"), "published at once, no stale copy");
  });

  await t.test("edits show at once and are recorded", async () => {
    const edit = { summary: "Edited summary.", bestMonths: "11, 12", budgetLow: "3000", budgetHigh: "8000", gettingThere: "Fly.", gettingAround: "Scooter.", note: "" };
    assert.equal((await call("PUT", "/api/v1/admin/destinations/goa", { ...edit, budgetHigh: "1" }, { cookie: b.cookie })).status, 422);
    assert.equal((await call("PUT", "/api/v1/admin/destinations/goa", edit, { cookie: b.cookie })).status, 200);
    assert.ok((await (await fetch(`${BASE}/destinations/goa`)).text()).includes("Edited summary."));
    const log = (await page("/admin/activity", b.cookie)).html;
    for (const a of ["owner.claimed", "security.second-step-on", "team.set", "package.create", "destination.update"]) assert.ok(log.includes(a), a);
  });

  await t.test("recovery ends every session and keeps the owner", async () => {
    assert.match(await owner("reset-second-step"), /Second step removed/);
    assert.equal((await page("/account", b.cookie)).to, "/login");
    const l = await call("POST", "/api/v1/auth/login", { email: "boss@example.com", password: "long enough pw" });
    assert.equal((await page("/admin", l.cookie!)).to, "/security");
    b = await secondStep(l.cookie!);
    assert.ok((await page("/admin", b.cookie)).html.includes("You own this platform"));
  });

  await t.test("quotes: only staff send them, only that customer answers, once", async () => {
    const c = await register("Quentin"), nosy = await register("Nora");
    const { ref } = (await call("POST", "/api/v1/enquiries", { ...enquiry, email: "quentin@example.com", destination: "leh" }, { cookie: c })).json.data;
    await mail("quentin@example.com", ref); await mail("boss@example.com", ref);
    const id = (await page("/admin/enquiries", b.cookie)).html.split(ref)[1].match(/admin\/enquiries\/([0-9a-f-]{36})/)![1];
    const q = { total: "45000", details: "Hotel and breakfast", validUntil: "2099-01-01" }, put = `/api/v1/admin/enquiries/${id}/quote`, ans = `/api/v1/enquiries/${ref}/quote`;
    assert.equal((await call("PUT", put, q, { cookie: c })).status, 403);
    assert.equal((await call("PUT", put, { ...q, validUntil: "2020-01-01" }, { cookie: b.cookie })).status, 422);
    assert.equal((await call("PUT", ans, { answer: "accepted" }, { cookie: c })).status, 409, "no quote yet");
    assert.equal((await call("PUT", put, q, { cookie: b.cookie })).status, 200);
    assert.ok((await mail("quentin@example.com", "Your quote")).includes("45,000"));
    assert.equal((await page(`/account/enquiries/${ref}`, nosy)).status, 404);
    assert.ok((await page(`/account/enquiries/${ref}`, c)).html.includes("45,000"));
    assert.equal((await call("PUT", ans, { answer: "accepted" }, { cookie: nosy })).status, 409);
    assert.equal((await call("PUT", ans, { answer: "accepted" }, { cookie: c })).status, 200);
    assert.equal((await call("PUT", ans, { answer: "declined" }, { cookie: c })).status, 409);
    assert.equal((await call("PUT", put, { ...q, total: "90000" }, { cookie: b.cookie })).status, 409, "an accepted price can't change");
    assert.equal((await call("DELETE", "/api/v1/me", { password: "long enough pw" }, { cookie: b.cookie })).status, 403, "the owner can't delete the account");
  });

  await t.test("JaskAi: settings, facts, safeguards and failure", async () => {
    const me = await register("Meena");
    const ask = (content: string, cookie = me) => call("POST", "/api/v1/jaskai", { messages: [{ role: "user", content }], page: "/destinations/hampi" }, { cookie });
    assert.equal((await call("GET", "/api/v1/jaskai")).status, 401);
    assert.equal((await call("GET", "/api/v1/jaskai", undefined, { cookie: me })).json.data.name, "Meena");

    await call("POST", "/api/v1/enquiries", { ...enquiry, destination: "ooty" }, { cookie: me });
    const a = await ask("Three days somewhere quiet?");
    assert.equal(a.json.data.text, "Try Hampi for three quiet days.");
    assert.deepEqual(a.json.data.cards.map((c: { slug: string }) => c.slug), ["hampi"]);
    const system = sent.at(-1)!.body.messages[0].content;
    assert.equal(sent.at(-1)!.auth, "Bearer jsk_test");
    assert.ok(system.includes("Vittala Temple"), "knows the open page");
    assert.match(system, /ENQUIRIES: LT-\w+ Ooty, status new/);
    assert.ok(!system.includes("example.com") && !system.includes("Asha"), "no contact details, nobody else's data");

    reply = { status: 200, text: "Great news, I have booked your hotel in Goa." };
    assert.match((await ask("Book it")).json.data.text, /can't book/);
    reply = { status: 503, text: "" };
    const down = await ask("4 days in the mountains in May under ₹20,000");
    assert.equal(down.json.data.outcome, "failed");
    assert.ok(down.json.data.cards.length > 0, "site search still helps");
    reply = { status: 200, text: "Fine." };

    const base = { enabled: "on", voice: "on", welcome: "Hello there", rate: "1", model: "jask-prime-4", dailyLimit: "5", retentionDays: "0", "tool-search": "on" };
    assert.equal((await call("PUT", "/api/v1/admin/jaskai", base, { cookie: me })).status, 403);
    assert.equal((await call("PUT", "/api/v1/admin/jaskai", base, { cookie: b.cookie })).status, 200);
    const s = (await call("GET", "/api/v1/jaskai", undefined, { cookie: me })).json.data;
    assert.deepEqual([s.welcome, s.autoGreet, s.languages], ["Hello there", false, ["en-IN"]]);
    await ask("And Ooty?");
    assert.equal(sent.at(-1)!.body.model, "jask-prime-4");
    assert.ok(!sent.at(-1)!.body.messages[0].content.includes("ENQUIRIES"), "a tool that is off reads nothing");
    await ask("one more");
    assert.equal((await ask("over the limit")).status, 429);
    assert.ok(!(await page("/admin/jaskai", b.cookie)).html.includes("over the limit"), "words are not kept by default");

    await call("PUT", "/api/v1/admin/jaskai", { ...base, enabled: undefined }, { cookie: b.cookie });
    assert.equal((await call("GET", "/api/v1/jaskai", undefined, { cookie: me })).json.data.off, true);
  });
});
test("plain requests are understood", () => {
  const t = draftFrom("Chennai to Kashmir for seven days with 2 people under ₹90,000", places as never)!;
  assert.deepEqual([t.destination.slug, t.days.length, t.travellers, t.budget], ["srinagar", 7, 2, 90000]);
  assert.equal(draftFrom("from Goa to Hampi for 2 days", places as never)!.destination.slug, "hampi");
  const w = understand("I want to go from Chennai to Kashmir for seven days with 4 people. My budget is ₹80,000 in May");
  assert.deepEqual([w.days, w.people, w.budget, w.month], [7, 4, 20000, 5]);
  assert.deepEqual([understand("a weekend by the beach under 15k").days, understand("a weekend by the beach under 15k").budget], [2, 15000]);
  assert.equal(understand("budget 1.5 lakh abroad").budget, 150000);
  assert.equal(understand("may I ask something").month, undefined);
  assert.equal(understand("next month", 12).month, 1);
  const got = find(places as never, understand("mountains in July under 30000"));
  assert.ok(got.length && got.every((d) => d.themes.includes("mountains") && d.best_months.includes(7)));
});
