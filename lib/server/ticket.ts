import "server-only";
import { createHash } from "node:crypto";
import { leadingZeroBits } from "../pow";
import { mac, randomId, same } from "./crypto";
import { env } from "./env";
import { ApiError } from "./http";

/**
 * Bot protection that needs no third party. The browser asks for a signed
 * ticket, spends a moment solving it, and can use it once.
 */
const MIN_AGE = 3_000;
const MAX_AGE = 24 * 3600_000;
export const BITS = 14;

export function issueTicket(at = Date.now()) {
  const head = `${randomId(18)}.${at.toString(36)}.${BITS}`;
  return `${head}.${mac("ticket", head)}`;
}

export function checkTicket(ticket: string, nonce: string): string {
  const [id, at, bits, sig] = ticket.split(".");
  if (!id || !sig || !same(sig, mac("ticket", `${id}.${at}.${bits}`))) {
    throw new ApiError(400, "ticket", "We couldn't verify this letter. Please try sealing it again.");
  }
  const age = Date.now() - parseInt(at, 36);
  if (age < MIN_AGE) throw new ApiError(400, "ticket", "That was very quick. Please wait a moment and try again.");
  if (age > MAX_AGE) throw new ApiError(400, "ticket", "This page has been open a long time. Please try sealing again.");
  const hash = createHash("sha256").update(`${ticket}:${nonce}`).digest();
  if (leadingZeroBits(hash) < Number(bits)) {
    throw new ApiError(400, "ticket", "We couldn't verify this letter. Please try sealing it again.");
  }
  return id;
}

export async function checkTurnstile(token: string | undefined) {
  const secret = env.turnstileSecret;
  if (!secret) return;
  const refuse = () => new ApiError(400, "human", "Please complete the quick human check, then try again.");
  if (!token) throw refuse();
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret, response: token }),
    signal: AbortSignal.timeout(5000),
  });
  const out = (await res.json()) as { success?: boolean };
  if (!out.success) throw refuse();
}
