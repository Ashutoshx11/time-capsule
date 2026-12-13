import { z } from "zod";
import { dropLetters } from "@/lib/server/cache";
import { body, json, route } from "@/lib/server/http";
import { lookup, withdraw } from "@/lib/server/letters";
import { limit } from "@/lib/server/limit";

const input = z.object({ key: z.string().min(20, "That key looks too short.").max(80) });

/** Checks on a letter. Posted, so the key never ends up in a URL or a log. */
export const POST = route(async (req) => {
  const { key } = await body(req, input);
  await limit(req, "key", 30, 600);
  return json(await lookup(key));
});

export const DELETE = route(async (req) => {
  const { key } = await body(req, input);
  await limit(req, "key", 30, 600);
  const done = await withdraw(key);
  dropLetters();
  return json({ number: done.number, status: done.status });
});
