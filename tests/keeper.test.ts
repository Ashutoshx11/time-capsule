import { expect, test } from "vitest";
import { GET as desk, POST as decide } from "@/app/api/keeper/letters/route";
import { DELETE as logout, POST as login } from "@/app/api/keeper/session/route";
import { GET as read } from "@/app/api/letters/route";
import { POST as report } from "@/app/api/reports/route";
import { db } from "@/lib/server/db";
import { travel } from "./setup";
import { letter, request, send, slugOf } from "./helpers";

process.env.KEEPER_PASSWORD = "a-long-test-password";

async function signIn(password = "a-long-test-password", headers = {}) {
  const res = await login(request("/api/keeper/session", "POST", { password }, headers));
  return { status: res.status, cookie: res.headers.get("set-cookie")?.split(";")[0] ?? "", raw: res.headers.get("set-cookie") ?? "" };
}
const list = async (tab: string, cookie: string) => (await desk(request(`/api/keeper/letters?tab=${tab}`, "GET", undefined, { cookie }))).json();

test("nobody reaches the desk without signing in", async () => {
  await send(await letter());
  for (const cookie of ["", "keeper=", "keeper=9999999999999.forged", `keeper=${Date.now() + 1e6}.`]) {
    const res = await desk(request("/api/keeper/letters", "GET", undefined, { cookie }));
    expect(res.status).toBe(401);
    expect(await res.text()).not.toContain("sea");
    expect((await decide(request("/api/keeper/letters", "POST", { ids: [crypto.randomUUID()], status: "approved" }, { cookie }))).status).toBe(401);
  }
});

test("the password is checked, guesses are limited, and the cookie is locked down", async () => {
  const { raw } = await signIn();
  expect(raw).toMatch(/HttpOnly; SameSite=Strict/);
  expect((await logout(request("/api/keeper/session", "DELETE"))).headers.get("set-cookie")).toContain("Max-Age=0");
  const tries = [];
  for (let i = 0; i < 12; i++) tries.push((await signIn("wrong", { "x-real-ip": "9.9.9.9" })).status);
  expect(tries.slice(0, 10)).toEqual(Array(10).fill(401));
  expect(tries.slice(10)).toEqual([429, 429]);
  // Even with no address to go by, guessing is limited.
  const blind = [];
  for (let i = 0; i < 11; i++) blind.push((await signIn("wrong", { "x-real-ip": "" })).status);
  expect(blind.at(-1)).toBe(429);
});

test("changing the password ends old sessions", async () => {
  const { cookie } = await signIn();
  process.env.KEEPER_PASSWORD = "another-long-password";
  expect((await desk(request("/api/keeper/letters", "GET", undefined, { cookie }))).status).toBe(401);
  process.env.KEEPER_PASSWORD = "a-long-test-password";
});

test("flagged letters come first, and only approved ones open", async () => {
  const { cookie } = await signIn();
  await send(await letter({ message: "Plain letter" }));
  await send(await letter({ message: "Write to me at someone@example.com" }));
  await send(await letter({ message: "Buy now" }));
  const queue = await list("waiting", cookie);
  expect(queue.letters.map((l: { message: string }) => l.message)).toEqual(["Write to me at someone@example.com", "Plain letter", "Buy now"]);
  expect(queue.letters[0].flags).toEqual(["contact"]);

  const post = (id: string, status: string) => decide(request("/api/keeper/letters", "POST", { ids: [id], status }, { cookie }));
  await post(queue.letters[1].id, "approved");
  await post(queue.letters[2].id, "rejected");
  expect((await list("waiting", cookie)).counts).toEqual({ waiting: 1, reported: 0, approved: 1, rejected: 1 });

  await travel("2027-01-01T00:00:00Z");
  const open = await (await read(request("/api/letters"))).json();
  expect(open.letters.map((l: { message: string }) => l.message)).toEqual(["Plain letter"]);

  const log = await db()`select action, count(*)::int as n from capsule.keeper_log group by action order by action`;
  expect(log.map((r) => `${r.action} ${r.n}`)).toEqual(["approved 1", "read 2", "rejected 1"]);
});

test("a letter cleared after reports can't be taken down again by reports", async () => {
  const { cookie } = await signIn();
  const { data } = await send(await letter({ message: "Unpopular opinion" }));
  const id = (await list("waiting", cookie)).letters[0].id;
  const keep = () => decide(request("/api/keeper/letters", "POST", { ids: [id], status: "approved" }, { cookie }));
  await keep();
  await travel("2027-01-02T00:00:00Z");
  const slug = await slugOf(data.number);
  const pile = async () => {
    for (let i = 0; i < 4; i++) await report(request("/api/reports", "POST", { slug, reason: "other" }));
  };
  const visible = async () => (await (await read(request("/api/letters"))).json()).letters.length;
  await pile();
  expect(await visible()).toBe(0);
  expect((await list("reported", cookie)).letters).toHaveLength(1);
  await keep();
  expect(await visible()).toBe(1);
  await pile();
  expect(await visible()).toBe(1);
});

test("a withdrawn letter can't be brought back from the desk", async () => {
  const { cookie } = await signIn();
  const { data } = await send(await letter());
  const id = (await list("waiting", cookie)).letters[0].id;
  const { DELETE } = await import("@/app/api/my-letter/route");
  await DELETE(request("/api/my-letter", "DELETE", { key: data.withdrawToken }));
  const res = await decide(request("/api/keeper/letters", "POST", { ids: [id], status: "approved" }, { cookie }));
  expect(await res.json()).toEqual({ done: 0 });
});
