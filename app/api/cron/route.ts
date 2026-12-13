import { same } from "@/lib/server/crypto";
import { ApiError, json, route } from "@/lib/server/http";
import { housekeeping, sendOpeningMail } from "@/lib/server/notify";

export const maxDuration = 60;

/** Called on a schedule. Sends the opening emails once the day comes. */
export const GET = route(async (req) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || !same(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
    throw new ApiError(401, "unauthorized", "Not allowed.");
  }
  await housekeeping();
  return json(await sendOpeningMail());
});
