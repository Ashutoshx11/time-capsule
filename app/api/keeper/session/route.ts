import { z } from "zod";
import { body, json, requireSameOrigin, route } from "@/lib/server/http";
import { login, sessionCookie } from "@/lib/server/keeper";
import { limit } from "@/lib/server/limit";

export const POST = route(async (req) => {
  const { password } = await body(req, z.object({ password: z.string().max(200) }));
  await limit(req, "keeper", 10, 900, true);
  return json({ ok: true }, { headers: { "Set-Cookie": sessionCookie(login(password)) } });
});

export const DELETE = route(async (req) => {
  requireSameOrigin(req);
  return json({ ok: true }, { headers: { "Set-Cookie": sessionCookie("") } });
});
