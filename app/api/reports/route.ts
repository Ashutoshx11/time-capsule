import { z } from "zod";
import { reasonKeys } from "@/lib/letter";
import { dropLetters } from "@/lib/server/cache";
import { body, json, route } from "@/lib/server/http";
import { report } from "@/lib/server/letters";
import { limit, visitorMac } from "@/lib/server/limit";

const input = z.object({
  slug: z.string().regex(/^[a-z0-9]{14}$/),
  reason: z.enum(reasonKeys),
  detail: z.string().trim().max(500).nullish(),
});

export const POST = route(async (req) => {
  const r = await body(req, input);
  await limit(req, "report", 20, 3600);
  const { hidden } = await report(r.slug, r.reason, r.detail || null, visitorMac(req, "report") ?? "unknown");
  if (hidden) dropLetters();
  return json({ ok: true }, { status: 201 });
});
