import type { ChainClient } from "tlock-js";

/**
 * Locks a letter until a moment in time, with no server.
 *
 * drand is a public network, run by many independent organisations, that
 * publishes one signature every three seconds. A letter is encrypted to a
 * future signature. Until it is published that key doesn't exist anywhere, so
 * nobody can open the letter early. https://docs.drand.love/docs/timelock-encryption
 */
const CHAIN = {
  public_key:
    "83cf0f2896adee7eb8b5f01fcad3912212c437e0073e911fb90022d3e760183c8c4b450b6a0a6c3ac6a5776a2d1064510d1fec758c921cc22b0e17e63aaf4bcb5ed66304de9cf809bd274ca73bab4af5a6e9c76a4bc09e76eae8991ef5ece45a",
  period: 3,
  genesis_time: 1692803367,
  hash: "52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971",
  groupHash: "f477d5c89f21a17c863a7f937c6a6d15859414d2be09cd448d4279af331c5d3e",
  schemeID: "bls-unchained-g1-rfc9380",
  metadata: { beaconID: "quicknet" },
};
/** Any one of these is enough. next.config.ts allows the same list. */
export const KEY_HOSTS = ["https://drand.cloudflare.com", "https://api.drand.sh", "https://api2.drand.sh", "https://api3.drand.sh"];

type Beacon = { round: number; randomness: string; signature: string };

const roundAt = (ms: number) => Math.ceil((ms / 1000 - CHAIN.genesis_time) / CHAIN.period) + 1;
const timeOf = (round: number) => (CHAIN.genesis_time + (round - 1) * CHAIN.period) * 1000;

export type Letter = { message: string; to: string; from: string; /** YYYY-MM-DD, where it was written. */ day: string };
/** What can be read from the outside of the envelope. */
export type Envelope = { to: string; from: string; opensAt: number; body: string };
export type SealError = "broken" | "early" | "offline";
export class CantOpen extends Error {
  constructor(public why: SealError) {
    super(why);
  }
}

const LIMIT = 64 * 1024;

async function pipe(bytes: Uint8Array<ArrayBuffer>, through: CompressionStream | DecompressionStream) {
  const reader = new Blob([bytes]).stream().pipeThrough(through).getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    // A link can come from anyone, so don't let a small one unpack into a huge one.
    if ((size += value.length) > LIMIT) throw new CantOpen("broken");
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

function toUrl(bytes: Uint8Array) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
const fromUrl = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const utf8 = (s: string) => new TextEncoder().encode(s);
const text = (b: Uint8Array) => new TextDecoder("utf-8", { fatal: true }).decode(b);

/** Short, so it can tell at once if an app cut the end off a link. */
const check = async (s: string) => toUrl(new Uint8Array(await crypto.subtle.digest("SHA-256", utf8(s))).slice(0, 6));

const client = (get: (round: number) => Promise<Beacon>) =>
  ({
    options: { disableBeaconVerification: false, noCache: false },
    chain: () => ({ baseUrl: KEY_HOSTS[0], info: async () => CHAIN }),
    get,
    latest: () => Promise.reject(new Error("not used")),
  }) as unknown as ChainClient;

/** Returns everything that goes after the # in a link. Nothing leaves the browser. */
export async function seal(letter: Letter, opensAt: number): Promise<string> {
  const { timelockEncrypt, Buffer } = await import("tlock-js");
  const packed = await pipe(utf8(JSON.stringify([letter.message, letter.to, letter.from, letter.day])), new CompressionStream("deflate-raw"));
  const armored = await timelockEncrypt(roundAt(opensAt), Buffer.from(packed), client(() => Promise.reject(new Error("not used"))));
  const body = armored.replace(/-----[^-]+-----|\s/g, "").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  // Names are written on the outside, so a letter knows who it's for before it opens.
  const front = `1.${toUrl(utf8(JSON.stringify([letter.to, letter.from])))}.${body}`;
  return `${front}.${await check(front)}`;
}

/** Reads the outside of the envelope. */
export async function look(hash: string): Promise<Envelope> {
  try {
    const [version, names, body, sum, ...rest] = hash.replace(/^#/, "").split(".");
    if (version !== "1" || rest.length || sum !== (await check(`1.${names}.${body}`))) throw new Error();
    const [to, from] = JSON.parse(text(fromUrl(names))) as unknown[];
    const stanza = /^age-encryption\.org\/v1\n-> tlock (\d{1,12}) ([0-9a-f]{64})\n/.exec(atob(fromBody(body)).slice(0, 200));
    if (!stanza || stanza[2] !== CHAIN.hash || typeof to !== "string" || typeof from !== "string") throw new Error();
    return { to: to.slice(0, 60), from: from.slice(0, 60), opensAt: timeOf(Number(stanza[1])), body };
  } catch {
    throw new CantOpen("broken");
  }
}
const fromBody = (body: string) => body.replace(/-/g, "+").replace(/_/g, "/");

/**
 * Asks every place for the key, half a second apart, and takes the first that
 * has it. On a weak connection one host can be quick while another hangs.
 */
async function fetchKey(round: number): Promise<Beacon> {
  let early = false;
  const enough = new AbortController();
  const { signal } = enough;
  const timer = setTimeout(() => enough.abort(), 30_000);
  const ask = async (host: string, i: number) => {
    await new Promise((r) => setTimeout(r, i * 500));
    signal.throwIfAborted();
    const res = await fetch(`${host}/${CHAIN.hash}/public/${round}`, { signal, referrerPolicy: "no-referrer" });
    early ||= res.status === 425 || res.status === 404;
    if (!res.ok) throw new Error(String(res.status));
    const beacon = (await res.json()) as Beacon;
    if (beacon.round !== round) throw new Error("wrong round");
    return beacon;
  };
  try {
    return await Promise.any(KEY_HOSTS.map(ask));
  } catch {
    throw new CantOpen(early ? "early" : "offline");
  } finally {
    clearTimeout(timer);
    enough.abort();
  }
}

/** Opens a letter once its key exists. The key's signature is checked too. */
export async function unseal(e: Envelope): Promise<Letter> {
  const beacon = await fetchKey(roundAt(e.opensAt));
  try {
    const { timelockDecrypt } = await import("tlock-js");
    const lines = fromBody(e.body).padEnd(Math.ceil(e.body.length / 4) * 4, "=").match(/.{1,64}/g)!;
    const armored = `-----BEGIN AGE ENCRYPTED FILE-----\n${lines.join("\n")}\n${lines.at(-1)!.length === 64 ? "\n" : ""}-----END AGE ENCRYPTED FILE-----`;
    const packed = await timelockDecrypt(armored, client(async () => beacon));
    const [message, to, from, day] = JSON.parse(text(await pipe(new Uint8Array(packed), new DecompressionStream("deflate-raw")))) as unknown[];
    if ([message, to, from, day].some((v) => typeof v !== "string")) throw new Error();
    return { message, to, from, day } as Letter;
  } catch {
    throw new CantOpen("broken");
  }
}
