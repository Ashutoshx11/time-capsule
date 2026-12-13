import { z } from "zod";
import { env } from "@/lib/server/env";
import { ApiError, body, json, route } from "@/lib/server/http";
import { limit } from "@/lib/server/limit";
import { confirm, leave, subscribe } from "@/lib/server/notify";

export const POST = route(async (req) => {
  const { email } = await body(req, z.object({ email: z.email("That email address doesn't look right.").max(254) }));
  if (!env.mail) throw new ApiError(503, "no_mail", "Email reminders aren't available right now.");
  await limit(req, "notify", 6, 3600);
  await subscribe(email);
  return json({ ok: true });
});

const token = z.object({ token: z.string().min(20).max(80) });

export const PUT = route(async (req) => {
  const input = await body(req, token);
  await limit(req, "notify-token", 30, 600);
  if (!(await confirm(input.token))) throw new ApiError(404, "expired", "This link has expired. You can sign up again.");
  return json({ ok: true });
});

export const DELETE = route(async (req) => {
  const input = await body(req, token);
  await limit(req, "notify-token", 30, 600);
  await leave(input.token);
  return json({ ok: true });
});
