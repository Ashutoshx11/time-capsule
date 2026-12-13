import { json, route } from "@/lib/server/http";
import { leave } from "@/lib/server/notify";
import { limit } from "@/lib/server/limit";

/** One-click unsubscribe, posted by the mail app itself (RFC 8058). */
export const POST = route(async (req) => {
  await limit(req, "notify-token", 30, 600);
  const token = new URL(req.url).searchParams.get("t");
  if (token) await leave(token);
  return json({ ok: true });
});
