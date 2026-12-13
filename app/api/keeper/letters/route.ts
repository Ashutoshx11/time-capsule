import { z } from "zod";
import { dropLetters } from "@/lib/server/cache";
import { body, json, route } from "@/lib/server/http";
import { decide, desk, requireKeeper, TABS } from "@/lib/server/keeper";

export const GET = route(async (req) => {
  requireKeeper(req);
  const q = new URL(req.url).searchParams;
  const tab = TABS.find((t) => t === q.get("tab")) ?? "waiting";
  return json(await desk(tab, Math.max(0, Math.min(1e6, Math.floor(Number(q.get("after")) || 0)))));
});

export const POST = route(async (req) => {
  requireKeeper(req);
  const { ids, status } = await body(req, z.object({ ids: z.array(z.uuid()).min(1).max(50), status: z.enum(["approved", "rejected", "pending"]) }));
  const done = await decide(ids, status);
  dropLetters();
  return json({ done });
});
