import "server-only";
import { mac } from "./crypto";
import { db } from "./db";
import { ApiError } from "./http";

let warned = false;

function clientIp(req: Request): string | null {
  const ip = req.headers.get(process.env.CLIENT_IP_HEADER || "x-real-ip")?.split(",")[0].trim();
  if (!ip && process.env.NODE_ENV === "production" && !warned) {
    warned = true;
    console.error("[limit] No client IP header found, so per-visitor limits are off. Set CLIENT_IP_HEADER.");
  }
  // IPv6 users usually hold a whole /64, so limit by that.
  return ip ? (ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip) : null;
}

/** Not reversible without CAPSULE_SECRET, and different every day. */
export function visitorMac(req: Request, purpose: string) {
  const ip = clientIp(req);
  return ip && mac(`visitor:${purpose}:${new Date().toISOString().slice(0, 10)}`, ip);
}

export async function limit(req: Request, name: string, max: number, windowSeconds: number, strict = false) {
  // Strict limits count visitors without an address together instead of letting them through.
  const who = visitorMac(req, name) ?? (strict ? "unknown" : null);
  if (!who) return;
  const slot = Math.floor(Date.now() / 1000 / windowSeconds);
  const resets = (slot + 1) * windowSeconds;
  const [row] = await db()`
    insert into capsule.rate_limits (bucket, expires_at)
    values (${`${name}:${slot}:${who}`}, to_timestamp(${resets}))
    on conflict (bucket) do update set hits = capsule.rate_limits.hits + 1
    returning hits`;
  if (row.hits > max) {
    const wait = Math.max(1, Math.ceil(resets - Date.now() / 1000));
    throw new ApiError(429, "slow_down", "That's a lot of requests from your connection. Please wait a little and try again.", {
      "Retry-After": String(wait),
    });
  }
}
