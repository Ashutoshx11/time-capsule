import { connection } from "next/server";
import { homeCard } from "@/lib/server/card";
import { phase } from "@/lib/server/clock";
import { route } from "@/lib/server/http";

/** The picture people see when they share the front page. Follows the phase. */
export const GET = route(async () => {
  await connection();
  return homeCard(phase());
});
