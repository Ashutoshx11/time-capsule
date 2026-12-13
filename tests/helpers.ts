import { randomUUID } from "node:crypto";
import { POST } from "@/app/api/letters/route";
import { solve } from "@/lib/pow";
import { db } from "@/lib/server/db";
import { issueTicket } from "@/lib/server/ticket";

export const SITE = "http://localhost:3000";
let ip = 1;

export function request(path: string, method = "GET", data?: unknown, headers: Record<string, string> = {}) {
  return new Request(SITE + path, {
    method,
    headers: { "content-type": "application/json", host: "localhost:3000", origin: SITE, "x-real-ip": `10.0.${ip >> 8}.${ip++ & 255}`, ...headers },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
}

export async function letter(over: Record<string, unknown> = {}) {
  const ticket = issueTicket(Date.now() - 10_000);
  return {
    message: "I hope the sea is still there.",
    name: "Mira",
    country: "IN",
    category: "dream",
    email: "",
    consent: true,
    idempotencyKey: randomUUID(),
    ticket,
    nonce: await solve(ticket),
    ...over,
  };
}

export async function send(data: unknown, headers?: Record<string, string>) {
  const res = await POST(request("/api/letters", "POST", data, headers));
  return { status: res.status, data: await res.json() };
}

export const approve = (number: number) => db()`update capsule.letters set status = 'approved' where number = ${number}`;
export const slugOf = async (number: number) => (await db()`select slug from capsule.letters where number = ${number}`)[0].slug as string;
export const count = async () => Number((await db()`select count(*) as n from capsule.letters`)[0].n);
