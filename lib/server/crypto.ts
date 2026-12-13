import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "./env";

/**
 * AES-256-GCM. Keys are given as "id:base64,id:base64". The first one encrypts,
 * all of them decrypt, so a key can be rotated without rewriting old rows.
 * The context is authenticated, so one letter's ciphertext cannot be moved
 * onto another row.
 */
function keyring(spec: string) {
  const ring = new Map<string, Buffer>();
  for (const part of spec.split(",")) {
    const at = part.indexOf(":");
    const key = Buffer.from(part.slice(at + 1).trim(), "base64");
    if (at < 1 || key.length !== 32) throw new Error("Encryption keys must look like id:<base64 of 32 bytes>.");
    ring.set(part.slice(0, at).trim(), key);
  }
  return ring;
}

type Vault = "letter" | "email";
const ringFor = (v: Vault) => keyring(v === "letter" ? env.letterKeys : env.emailKeys);

export function encrypt(vault: Vault, context: string, plain: string) {
  const [keyId, key] = ringFor(vault).entries().next().value!;
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key, iv);
  c.setAAD(Buffer.from(`${vault}:${context}`));
  const body = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return { keyId, data: Buffer.concat([iv, c.getAuthTag(), body]) };
}

export function decrypt(vault: Vault, context: string, keyId: string, data: Uint8Array) {
  const key = ringFor(vault).get(keyId);
  if (!key) throw new Error(`No ${vault} key with id "${keyId}".`);
  const buf = Buffer.from(data);
  const d = createDecipheriv("aes-256-gcm", key, buf.subarray(0, 12));
  d.setAAD(Buffer.from(`${vault}:${context}`));
  d.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString("utf8");
}

export const mac = (purpose: string, value: string) =>
  createHmac("sha256", env.secret).update(`${purpose}\0${value}`).digest("base64url");

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export function same(a: string, b: string) {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
}

// No vowels or lookalikes, so ids are easy to read and never spell anything.
const ALPHABET = "23456789bcdfghjkmnpqrstvwxyz";
export function randomId(length: number) {
  let out = "";
  while (out.length < length) {
    for (const b of randomBytes(length)) {
      if (b < 252 && out.length < length) out += ALPHABET[b % 28];
    }
  }
  return out;
}

const BASE32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
/** 160 bits in eight groups of four. Can be written on paper and typed back. */
export function withdrawToken(letterId: string) {
  const bytes = createHmac("sha256", env.secret).update(`withdraw\0${letterId}`).digest().subarray(0, 20);
  let bits = "";
  for (const b of bytes) bits += b.toString(2).padStart(8, "0");
  const chars = bits.match(/.{5}/g)!.map((b) => BASE32[parseInt(b, 2)]).join("");
  return chars.match(/.{4}/g)!.join("-");
}

export const hashToken = (token: string) =>
  sha256(token.toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1"));
