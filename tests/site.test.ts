// Runs the built site with an in-memory PostgreSQL and uses it the way a browser would.
// Build first: npm run build
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const PORT = 3177, BASE = `http://localhost:${PORT}`;
const dir = path.join(mkdtempSync(path.join(tmpdir(), "lt-")), "pg");
const env = { ...process.env, DATABASE_URL: "", ALLOW_EMBEDDED_DB: "1", EMBEDDED_DB_DIR: dir, APP_ORIGIN: BASE };
let server: ChildProcess;

async function start() {
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { env, stdio: "ignore" });
  for (let i = 0; i < 120; i++) {
    if (await fetch(`${BASE}/api/health`).then((r) => r.ok, () => false)) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("the site did not start");
}
const stop = () => new Promise<void>((ok) => { server.once("exit", () => ok()); server.kill("SIGTERM"); });
before(start);
after(stop);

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
  for (const p of ["/", "/destinations", "/destinations?budget=1", "/destinations/shimla", "/destinations/munnar", "/packages", "/packages/agra-6-days", "/enquiry", "/login", "/register"])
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

test("admin: customers are refused; an admin's drafts stay hidden until published; changes are logged", async () => {
  const cookie = (await call("POST", "/api/v1/auth/register", { name: "Boss", email: "boss@example.com", password: "long enough pw" })).cookie!;
  const pack = { title: "Goa long weekend", slug: "goa-long-weekend", destinationSlug: "goa", category: "weekend", days: "3", nights: "2", priceInr: "18000", summary: "Three days by the sea.", inclusions: "Hotel\n\nBreakfast", exclusions: "", itinerary: "Arrive\nBeach\nLeave", status: "draft" };
  assert.equal((await call("PUT", "/api/v1/admin/packages/new", pack, { cookie })).status, 403);

  // The embedded database allows one process at a time, so pause the site for the command.
  await stop();
  await new Promise<void>((ok, bad) => spawn(process.execPath, ["--import", "tsx", "scripts/grant-admin.ts", "boss@example.com"], { env, stdio: "inherit" }).once("exit", (c) => (c === 0 ? ok() : bad(new Error("grant failed")))));
  await start();

  const made = await call("PUT", "/api/v1/admin/packages/new", pack, { cookie });
  assert.equal(made.status, 200);
  assert.equal((await fetch(`${BASE}/packages/goa-long-weekend`)).status, 404);
  assert.ok(!JSON.stringify((await call("GET", "/api/v1/packages")).json).includes("goa-long-weekend"));
  assert.equal((await call("PUT", "/api/v1/admin/packages/new", pack, { cookie })).status, 409);
  assert.equal((await call("PUT", `/api/v1/admin/packages/${made.json.data.id}`, { ...pack, status: "published" }, { cookie })).status, 200);
  const html = await (await fetch(`${BASE}/packages/goa-long-weekend`)).text();
  assert.ok(html.includes("Breakfast") && html.includes("18,000"));

  const list = await (await fetch(`${BASE}/admin`, { headers: { Cookie: cookie } })).text();
  const id = list.match(/"id":"([0-9a-f-]{36})"/)?.[1] ?? list.match(/\\"id\\":\\"([0-9a-f-]{36})\\"/)?.[1];
  assert.ok(id, "an enquiry id on the admin page");
  assert.equal((await call("PATCH", `/api/v1/admin/enquiries/${id}`, { status: "quoted" }, { cookie })).status, 200);
  assert.equal((await call("PATCH", `/api/v1/admin/enquiries/${id}`, { status: "paid" }, { cookie })).status, 422);
  const log = await (await fetch(`${BASE}/admin/activity`, { headers: { Cookie: cookie } })).text();
  for (const s of ["admin.grant", "package.create", "package.update", "enquiry.status"]) assert.ok(log.includes(s), s);
});
