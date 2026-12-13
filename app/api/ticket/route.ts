import { json, route } from "@/lib/server/http";
import { requireCollecting } from "@/lib/server/letters";
import { limit } from "@/lib/server/limit";
import { issueTicket } from "@/lib/server/ticket";

export const POST = route(async (req) => {
  requireCollecting();
  await limit(req, "ticket", 120, 3600);
  return json({ ticket: issueTicket() });
});
