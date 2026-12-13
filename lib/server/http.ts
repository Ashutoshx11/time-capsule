import "server-only";
import type { z } from "zod";
import { env } from "./env";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public headers: Record<string, string> = {},
  ) {
    super(message);
  }
}

const NO_STORE = { "Cache-Control": "no-store" };

export const json = (data: unknown, init: { status?: number; headers?: Record<string, string> } = {}) =>
  Response.json(data, { status: init.status ?? 200, headers: { ...NO_STORE, ...init.headers } });

type Handler<A extends unknown[]> = (req: Request, ...args: A) => Promise<Response>;

export function route<A extends unknown[]>(fn: Handler<A>): Handler<A> {
  return async (req, ...args) => {
    try {
      return await fn(req, ...args);
    } catch (e) {
      if (e instanceof ApiError) {
        return json({ error: e.code, message: e.message }, { status: e.status, headers: e.headers });
      }
      // The path and error class only. Never the body, which may be a letter.
      console.error(`[api] ${req.method} ${new URL(req.url).pathname}`, e instanceof Error ? `${e.name}: ${e.message}` : "unknown");
      return json(
        { error: "unavailable", message: "Something went wrong on our side. Please try again in a moment." },
        { status: 503, headers: { "Retry-After": "5" } },
      );
    }
  };
}

/** Browsers always send Origin on cross-site posts. Refuse other sites. */
export function requireSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return;
  let host: string;
  try {
    host = new URL(origin).host;
  } catch {
    throw new ApiError(403, "origin", "This request came from somewhere else.");
  }
  const allowed = [req.headers.get("host"), new URL(env.siteUrl).host];
  if (!allowed.includes(host)) throw new ApiError(403, "origin", "This request came from somewhere else.");
}

const MAX_BODY = 32_000;

export async function body<T extends z.ZodType>(req: Request, schema: T): Promise<z.output<T>> {
  requireSameOrigin(req);
  if (!req.headers.get("content-type")?.startsWith("application/json")) {
    throw new ApiError(415, "type", "Send JSON.");
  }
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) throw new ApiError(413, "size", "That's too long.");
  // Content-Length can be missing or wrong, so count what actually arrives.
  const reader = req.body?.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_BODY) {
      await reader.cancel();
      throw new ApiError(413, "size", "That's too long.");
    }
    chunks.push(value);
  }
  let data: unknown;
  try {
    data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new ApiError(400, "json", "That request couldn't be read.");
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new ApiError(400, "invalid", parsed.error.issues[0]?.message ?? "Check the form and try again.");
  return parsed.data;
}
