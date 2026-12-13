import { afterEach, describe, expect, it, vi } from "vitest";
import { look, seal, unseal } from "@/lib/seal";

const letter = { message: "I hope the sea is still there. 🌊\nमैं यहाँ था।", to: "Meera", from: "Ash", day: "2026-12-14" };
// A real key, published by drand in 2023 for round 1000.
const PAST = (1692803367 + 999 * 3) * 1000;
const KEY = { round: 1000, randomness: "fe290beca10872ef2fb164d2aa4442de4566183ec51c56ff3cd603d930e54fdd", signature: "b44679b9a59af2ec876b1a6b1ad52ea9b1615fc3982b19576350f93447cb1125e342b73a8dd2bacbe47e4b6b63ed5e39" };
const reply = (status: number, data?: unknown) => Promise.resolve(new Response(JSON.stringify(data ?? {}), { status }));
const network = (f: (url: string) => Promise<Response>) => vi.stubGlobal("fetch", vi.fn(f));

afterEach(() => vi.unstubAllGlobals());

describe("sealing", () => {
  it("opens to exactly what was written, and seals without the network", async () => {
    network(() => Promise.reject(new Error("offline")));
    const hash = await seal(letter, PAST);
    network((url) => (url.endsWith("/public/1000") ? reply(200, KEY) : reply(404)));
    expect(await unseal(await look(hash))).toEqual(letter);
  });

  it("works at every length around the edges of a line", async () => {
    network(() => reply(200, KEY));
    for (let n = 0; n < 70; n++) {
      const message = Array.from({ length: n }, (_, i) => String.fromCharCode(97 + ((i * 7 + n) % 26))).join("") + "!";
      expect((await unseal(await look(await seal({ ...letter, message }, PAST)))).message).toBe(message);
    }
  });

  it("shows the names and the exact moment, and not the words", async () => {
    const at = Date.UTC(2027, 0, 1);
    const hash = await seal(letter, at);
    expect(await look(hash)).toMatchObject({ to: "Meera", from: "Ash", opensAt: at });
    const readable = hash.split(".").map((p) => Buffer.from(p, "base64url").toString()).join();
    expect(readable).not.toContain("sea");
    expect(hash).toMatch(/^[\w.-]+$/); // Nothing a chat app would trip over.
  });

  it("keeps the longest letter short enough to send", async () => {
    const message = Array.from({ length: 1500 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join("");
    expect((await seal({ ...letter, message }, PAST)).length).toBeLessThan(3000);
  });

  it("notices a link that was cut or changed, before opening day", async () => {
    const hash = await seal(letter, PAST);
    for (const bad of [hash.slice(0, -1), hash.slice(0, 200), hash.replace("1.", "2."), hash.slice(0, 80) + (hash[80] === "A" ? "B" : "A") + hash.slice(81), "", "nonsense"]) {
      await expect(look(bad), bad.slice(0, 20)).rejects.toMatchObject({ why: "broken" });
    }
  });
});

describe("the key", () => {
  it("says when it isn't out yet, and when the network is down", async () => {
    const e = await look(await seal(letter, Date.UTC(2027, 0, 1)));
    network(() => reply(425));
    await expect(unseal(e)).rejects.toMatchObject({ why: "early" });
    network(() => Promise.reject(new Error("offline")));
    await expect(unseal(e)).rejects.toMatchObject({ why: "offline" });
  });

  it("asks the next place when one is down", async () => {
    const hash = await seal(letter, PAST);
    network((url) => (url.includes("cloudflare") ? reply(200, KEY) : reply(503)));
    expect(await unseal(await look(hash))).toEqual(letter);
  });

  it("doesn't wait for a place that hangs", async () => {
    const hash = await seal(letter, PAST);
    network((url) => (url.includes("api3") ? reply(200, KEY) : new Promise(() => {})));
    expect(await unseal(await look(hash))).toEqual(letter);
  });

  it("refuses a forged key", async () => {
    const hash = await seal(letter, PAST);
    network(() => reply(200, { ...KEY, signature: KEY.signature.replace(/.$/, "8") }));
    await expect(unseal(await look(hash))).rejects.toMatchObject({ why: "broken" });
  });
});
