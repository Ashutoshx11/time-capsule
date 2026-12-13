import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import * as keyApi from "@/app/api/my-letter/route";
import * as letters from "@/app/api/letters/route";
import * as random from "@/app/api/letters/random/route";
import * as notify from "@/app/api/notify/route";
import * as reports from "@/app/api/reports/route";
import * as statsApi from "@/app/api/stats/route";
import * as ticketApi from "@/app/api/ticket/route";
import * as cron from "@/app/api/cron/route";
import { lengthOf, MAX_MESSAGE } from "@/lib/letter";
import { screen } from "@/lib/screen";
import { decrypt, encrypt } from "@/lib/server/crypto";
import { db } from "@/lib/server/db";
import { readLetter, forgetStats } from "@/lib/server/letters";
import { issueTicket } from "@/lib/server/ticket";
import { phaseAt } from "@/lib/time";
import { approve, count, letter, request, send, slugOf } from "./helpers";
import { dbClock, outbox, travel } from "./setup";

describe("the closing date", () => {
  it("changes phase on the exact millisecond, in UTC", () => {
    expect(phaseAt(Date.parse("2026-12-31T23:59:59.999Z"))).toBe("collecting");
    expect(phaseAt(Date.parse("2027-01-01T00:00:00.000Z"))).toBe("open");
  });

  it("takes a letter a few seconds before midnight", async () => {
    await travel("2026-12-31T23:59:50Z");
    expect((await send(await letter())).status).toBe(201);
  });

  it("refuses letters and tickets from midnight on", async () => {
    await travel("2027-01-01T00:00:00Z");
    expect(await send(await letter())).toMatchObject({ status: 403, data: { error: "closed" } });
    expect((await ticketApi.POST(request("/api/ticket", "POST"))).status).toBe(403);
    expect(await count()).toBe(0);
  });

  it("still refuses in the database if the app's clock is wrong", async () => {
    await dbClock("2027-01-01T00:00:00Z"); // The app still thinks it is December.
    expect(await send(await letter())).toMatchObject({ status: 403, data: { error: "closed" } });
    expect(await count()).toBe(0);
  });

  it("returns the receipt when a retry lands after midnight", async () => {
    const data = await letter();
    const first = await send(data);
    await travel("2027-01-01T00:00:05Z");
    expect(await send(data)).toEqual({ status: 200, data: first.data });
  });
});

describe("sealed means sealed", () => {
  const SECRET = "Nobody may read this before the new year.";

  async function everyPublicAnswer(number: number, share: string, key: string) {
    const slug = await slugOf(number);
    const { shared } = await import("@/lib/server/letters");
    const res = await Promise.all([
      letters.GET(request("/api/letters")),
      letters.GET(request("/api/letters?country=IN&category=dream")),
      random.GET(request("/api/letters/random")),
      reports.POST(request("/api/reports", "POST", { slug, reason: "other" })),
      statsApi.GET(request("/api/stats")),
      keyApi.POST(request("/api/my-letter", "POST", { key })),
    ]);
    const text = (await Promise.all(res.map((r) => r.text()))).join("\n") + JSON.stringify(await shared(share));
    return { status: res.map((r) => r.status), text, slug };
  }

  for (const date of ["2026-12-20T12:00:00Z", "2026-12-31T23:59:30Z"]) {
    it(`gives nothing away on ${date}`, async () => {
      const { data } = await send(await letter({ message: SECRET }));
      await approve(data.number); // Even a letter that has passed review.
      await travel(date);
      const { status, text, slug } = await everyPublicAnswer(data.number, data.shareId, data.withdrawToken);
      expect(status).toEqual([423, 423, 423, 423, 200, 200]);
      expect(text).not.toContain(SECRET);
      expect(text).not.toContain("Mira");
      expect(text).not.toContain(slug);
      await expect(readLetter(slug)).rejects.toMatchObject({ status: 423 });
    });
  }

  it("shows nothing if only the app's clock says it's time", async () => {
    const { data } = await send(await letter({ message: SECRET }));
    await approve(data.number);
    await travel("2027-01-01T00:00:00Z");
    await dbClock("2026-12-31T23:00:00Z");
    const res = await letters.GET(request("/api/letters"));
    expect(await res.json()).toEqual({ letters: [], next: null });
  });

  it("stores only ciphertext", async () => {
    const { data } = await send(await letter({ message: SECRET }));
    const [row] = await db()`select * from capsule.letters where number = ${data.number}`;
    const raw = Buffer.from(row.body).toString("latin1") + JSON.stringify(row);
    expect(raw).not.toContain(SECRET);
    expect(raw).not.toContain("Mira");
    expect(raw).not.toContain(data.withdrawToken);
  });

  it("ties ciphertext to its own letter", () => {
    const { keyId, data } = encrypt("letter", "one", "hello");
    expect(decrypt("letter", "one", keyId, data)).toBe("hello");
    expect(() => decrypt("letter", "two", keyId, data)).toThrow();
  });

  it("ignores the preview clock in production", async () => {
    vi.resetModules();
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("CAPSULE_TEST_CLOCK", "2027-02-01T00:00:00Z");
    const { now } = await import("@/lib/server/clock");
    expect(Math.abs(now() - Date.now())).toBeLessThan(1000);
    vi.unstubAllEnvs();
  });
});

describe("opening day", () => {
  it("shows approved letters only", async () => {
    const yes = await send(await letter({ message: "Approved" }));
    await send(await letter({ message: "Still waiting" }));
    const no = await send(await letter({ message: "Turned down" }));
    await approve(yes.data.number);
    await db()`update capsule.letters set status = 'rejected' where number = ${no.data.number}`;
    await travel("2027-01-01T00:00:00Z");
    const page = await (await letters.GET(request("/api/letters"))).json();
    expect(page.letters.map((l: { message: string }) => l.message)).toEqual(["Approved"]);
    // The number is on the author's share card. It must not lead to the words.
    expect(page.letters[0]).not.toHaveProperty("number");
    expect(JSON.stringify(page)).not.toContain(yes.data.shareId);
  });

  it("leads an author to their own letter", async () => {
    const { data } = await send(await letter());
    await approve(data.number);
    await travel("2027-01-01T00:00:00Z");
    const key = data.withdrawToken.toLowerCase().replaceAll("-", " ");
    const found = await (await keyApi.POST(request("/api/my-letter", "POST", { key }))).json();
    expect(found.slug).toBe(await slugOf(data.number));
  });

  it("opens the same letter again when it is the only one", async () => {
    const { data } = await send(await letter());
    await approve(data.number);
    await travel("2027-01-02T00:00:00Z");
    const slug = await slugOf(data.number);
    expect((await (await random.GET(request(`/api/letters/random?not=${slug}`))).json()).slug).toBe(slug);
  });

  it("pages through everything once, and filters", async () => {
    for (let i = 0; i < 20; i++) {
      const { data } = await send(await letter({ message: `No. ${i}`, country: i % 2 ? "JP" : "BR" }));
      await approve(data.number);
    }
    await travel("2027-01-02T00:00:00Z");
    const get = async (q: string) => (await letters.GET(request(`/api/letters${q}`))).json();
    const a = await get("");
    const b = await get(`?after=${a.next}`);
    const all = [...a.letters, ...b.letters].map((l) => l.message);
    expect(new Set(all).size).toBe(20);
    expect(b.next).toBeNull();
    const jp = await get("?country=JP");
    expect(jp.letters).toHaveLength(10);
    expect(jp.letters.every((l: { country: string }) => l.country === "JP")).toBe(true);
    const r = await (await random.GET(request("/api/letters/random"))).json();
    // "Open another" never hands back the letter you just read.
    expect((await (await random.GET(request(`/api/letters/random?not=${r.slug}`))).json()).slug).not.toBe(r.slug);
    expect(await readLetter(r.slug)).toBeTruthy();
  });

  it("hides a letter after enough separate reports, until a keeper clears it", async () => {
    const { data } = await send(await letter());
    await approve(data.number);
    await travel("2027-01-02T00:00:00Z");
    const slug = await slugOf(data.number);
    const report = (ip: string) => reports.POST(request("/api/reports", "POST", { slug, reason: "hate" }, { "x-real-ip": ip }));
    for (let i = 0; i < 6; i++) await report("9.9.9.9");
    expect(await readLetter(slug)).toBeTruthy(); // One person cannot do it alone.
    for (const ip of ["1.1.1.1", "2.2.2.2", "3.3.3.3"]) await report(ip);
    expect(await readLetter(slug)).toBeNull();
  });
});

describe("sending once", () => {
  it("gives a retry the same receipt", async () => {
    const data = await letter();
    const a = await send(data);
    const b = await send(data);
    expect(b.status).toBe(200);
    expect(b.data).toEqual(a.data);
    expect(await count()).toBe(1);
  });

  it("survives ten copies arriving together", async () => {
    const data = await letter();
    const all = await Promise.all(Array.from({ length: 10 }, () => send(data)));
    expect(new Set(all.map((r) => r.data.number)).size).toBe(1);
    expect(new Set(all.map((r) => r.data.withdrawToken)).size).toBe(1);
    expect(await count()).toBe(1);
  });

  it("refuses to reuse a key for different words", async () => {
    const data = await letter();
    await send(data);
    expect((await send({ ...data, message: "Something else" })).status).toBe(409);
  });
});

describe("bots and bad input", () => {
  it("uses each ticket once", async () => {
    const data = await letter();
    await send(data);
    expect(await send({ ...data, idempotencyKey: randomUUID() })).toMatchObject({ status: 400, data: { error: "ticket" } });
  });

  it("refuses forged, instant, stale and unsolved tickets", async () => {
    const forged = (await letter()).ticket.replace(/.$/, (c) => (c === "A" ? "B" : "A"));
    for (const over of [
      { ticket: forged },
      { ticket: issueTicket(Date.now()) },
      { ticket: issueTicket(Date.now() - 25 * 3600_000) },
      { ticket: "x" },
      { nonce: "not-it" },
    ]) {
      expect((await send(await letter(over))).status).toBe(400);
    }
    expect(await count()).toBe(0);
  });

  it("needs consent and sensible fields", async () => {
    for (const over of [
      { consent: false },
      { message: "   \n " },
      { message: "a".repeat(MAX_MESSAGE + 1) },
      { name: "n".repeat(41) },
      { country: "ZZ" },
      { category: "secret" },
      { email: "nope" },
      { website: "http://spam" },
    ]) {
      expect((await send(await letter(over))).status, JSON.stringify(over).slice(0, 60)).toBe(400);
    }
  });

  it("counts an emoji as one character and allows exactly 2,000", async () => {
    const message = "🌍".repeat(MAX_MESSAGE);
    expect(lengthOf(message)).toBe(MAX_MESSAGE);
    expect((await send(await letter({ message }))).status).toBe(201);
  });

  it("needs only the message and consent", async () => {
    const d = await letter({ name: "", country: "", category: "" });
    expect((await send(d)).status).toBe(201);
  });

  it("refuses other websites and huge bodies", async () => {
    expect((await send(await letter(), { origin: "https://evil.example" })).status).toBe(403);
    expect((await send(await letter({ extra: "x".repeat(40_000) }))).status).toBe(413);
  });

  it("slows down one address without affecting another", async () => {
    const from = { "x-real-ip": "7.7.7.7" };
    const codes = [];
    for (let i = 0; i < 21; i++) codes.push((await send(await letter(), from)).status);
    expect(codes.slice(0, 20).every((c) => c === 201)).toBe(true);
    expect(codes[20]).toBe(429);
    expect((await send(await letter(), { "x-real-ip": "8.8.8.8" })).status).toBe(201);
    const buckets = await db()`select bucket from capsule.rate_limits`;
    expect(JSON.stringify(buckets)).not.toContain("7.7.7.7");
  });
});

describe("taking a letter back", () => {
  it("erases the words and drops it from the count", async () => {
    const { data } = await send(await letter());
    const del = () => keyApi.DELETE(request("/api/my-letter", "DELETE", { key: data.withdrawToken }));
    expect((await del()).status).toBe(200);
    const [row] = await db()`select body, country, category, status from capsule.letters`;
    expect(row).toEqual({ body: null, country: null, category: null, status: "withdrawn" });
    expect((await (await statsApi.GET(request("/api/stats"))).json()).total).toBe(0);
    expect((await (await del()).json()).status).toBe("withdrawn"); // Doing it twice is fine.
    await travel("2027-01-01T00:00:00Z");
    expect((await (await letters.GET(request("/api/letters"))).json()).letters).toEqual([]);
  });

  it("still works once the capsule is open, and refuses a wrong key", async () => {
    const { data } = await send(await letter());
    await travel("2027-05-01T00:00:00Z");
    const bad = await keyApi.DELETE(request("/api/my-letter", "DELETE", { key: "0000-0000-0000-0000-0000-0000-0000-0000" }));
    expect(bad.status).toBe(404);
    expect((await keyApi.DELETE(request("/api/my-letter", "DELETE", { key: data.withdrawToken }))).status).toBe(200);
  });
});

describe("numbers and email", () => {
  it("counts exactly what is there", async () => {
    const get = async () => (forgetStats(), (await statsApi.GET(request("/api/stats"))).json());
    expect(await get()).toMatchObject({ total: 0, countries: {} });
    await send(await letter({ country: "IN" }));
    await send(await letter({ country: "IN" }));
    await send(await letter({ country: "" }));
    expect(await get()).toMatchObject({ total: 3, countries: { IN: 2 } });
  });

  it("keeps addresses encrypted and unconnected to letters", async () => {
    const { data } = await send(await letter({ email: "mira@example.com" }));
    expect(data.email).toBe("check-inbox");
    const [row] = await db()`select * from capsule.notify`;
    expect(Buffer.from(row.email).toString("latin1")).not.toContain("mira");
    const ids = Object.values((await db()`select id, share_id, slug from capsule.letters`)[0]);
    expect(ids.some((id) => JSON.stringify(row).includes(String(id)))).toBe(false);
  });

  it("writes once on opening day, only to people who confirmed", async () => {
    const join = (email: string) => notify.POST(request("/api/notify", "POST", { email }));
    await join("yes@example.com");
    await join("ignored@example.com");
    const token = outbox[0].text.match(/t=([\w-]+)/)![1];
    expect((await notify.PUT(request("/api/notify", "PUT", { token }))).status).toBe(200);
    outbox.length = 0;

    process.env.CRON_SECRET = "cron-secret";
    const run = (auth = "Bearer cron-secret") => cron.GET(request("/api/cron", "GET", undefined, { authorization: auth }));
    expect((await run("Bearer wrong")).status).toBe(401);
    expect(await (await run()).json()).toEqual({ sent: 0, failed: 0 }); // Not yet.
    await travel("2027-01-01T00:00:00Z");
    await Promise.all([run(), run()]);
    await run();
    expect(outbox.map((m) => m.to)).toEqual(["yes@example.com"]);
  });
});

describe("local text checks", () => {
  it("flags what keepers should see first and leaves ordinary writing alone", () => {
    expect(screen("write to me at a.b@mail.com")).toContain("contact");
    expect(screen("call +91 98765 43210")).toContain("contact");
    expect(screen("visit https://example.com")).toContain("link");
    expect(screen("some days I want to die")).toContain("distress");
    expect(screen("On January 1, 2027 I will be 31. In 1999-2004 we lived by the sea.")).toEqual([]);
  });
});
