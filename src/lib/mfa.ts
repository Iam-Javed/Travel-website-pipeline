import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const newSecret = () => Array.from(randomBytes(32), (b) => B32[b & 31]).join("");
function fromB32(s: string) {
  let bits = "";
  for (const c of s) bits += B32.indexOf(c).toString(2).padStart(5, "0");
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)));
}
/** RFC 6238: six digits, 30 seconds, SHA-1, as every authenticator app expects. */
export function codeAt(secret: string, step: number) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const h = createHmac("sha1", fromB32(secret)).update(counter).digest();
  const at = h[19] & 15;
  return String((h.readUInt32BE(at) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
export const nowStep = () => Math.floor(Date.now() / 30_000);
/** Returns the matching time step, allowing one step of clock drift, or null. */
export function matchStep(secret: string, code: string) {
  if (!/^\d{6}$/.test(code)) return null;
  for (const d of [0, -1, 1]) {
    const step = nowStep() + d;
    if (timingSafeEqual(Buffer.from(codeAt(secret, step)), Buffer.from(code))) return step;
  }
  return null;
}
export const otpauth = (secret: string, email: string) =>
  `otpauth://totp/${encodeURIComponent(`Let's Travel:${email}`)}?secret=${secret}&issuer=${encodeURIComponent("Let's Travel")}`;

export const newRecoveryCodes = () =>
  Array.from({ length: 8 }, () => Array.from(randomBytes(12), (b) => B32[b & 31]).join("").replace(/(.{4})(?=.)/g, "$1-"));
export const hashCode = (c: string) => createHash("sha256").update(c.toUpperCase().replace(/[^A-Z2-7]/g, "")).digest("hex");

/** Authenticator secrets are encrypted, so a copy of the database alone can't produce codes. */
function key() {
  const s = process.env.APP_SECRET;
  if (!s || s.length < 32) throw new Error("APP_SECRET (32 characters or more) is required for two-step sign-in");
  return Buffer.from(hkdfSync("sha256", s, "", "lets-travel mfa v1", 32));
}
export function seal(text: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  return Buffer.concat([iv, c.update(text, "utf8"), c.final(), c.getAuthTag()]).toString("base64");
}
export function open(sealed: string) {
  const b = Buffer.from(sealed, "base64");
  const d = createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(-16));
  return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).toString("utf8");
}
