"use client";

import type { Draft } from "./draft";
import type { Receipt } from "./letter";
import { solve } from "./pow";

export class SubmitError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

async function post(url: string, data?: unknown) {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new SubmitError("offline", "We couldn’t reach the capsule. Your letter is safe on this device. Check your connection and try again.");
  }
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new SubmitError(out.error ?? "unavailable", out.message ?? "Something went wrong. Please try again.");
  return out;
}

type Pass = { ticket: string; nonce: string; at: number };
let pass: Promise<Pass> | null = null;

/** Starts the bot check while someone is still writing, so sealing feels instant. */
export function prepare() {
  pass ??= (async () => {
    const { ticket } = await post("/api/ticket");
    const at = Date.now();
    return { ticket, nonce: await solve(ticket), at };
  })();
  pass.catch(() => (pass = null));
  return pass;
}

export async function submit(draft: Draft, email: string, turnstile?: string): Promise<Receipt> {
  const { key, ...letter } = draft;
  for (let tries = 0; ; tries++) {
    let p = await prepare();
    if (Date.now() - p.at > 20 * 3600_000) {
      pass = null;
      p = await prepare();
    }
    const young = 3200 - (Date.now() - p.at);
    if (young > 0) await new Promise((r) => setTimeout(r, young));
    try {
      const out = await post("/api/letters", { ...letter, email, consent: true, idempotencyKey: key, ticket: p.ticket, nonce: p.nonce, turnstile, website: "" });
      pass = null;
      return out as Receipt;
    } catch (e) {
      const code = e instanceof SubmitError ? e.code : "";
      // Same key, so trying again can never seal a second copy.
      if (code === "ticket") pass = null;
      if (tries < 2 && ["ticket", "offline", "unavailable"].includes(code)) {
        await new Promise((r) => setTimeout(r, 700 * (tries + 1)));
        continue;
      }
      throw e;
    }
  }
}
