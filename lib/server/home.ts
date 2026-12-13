import "server-only";
import { cacheLife } from "next/cache";
import { phase } from "./clock";
import { stats } from "./letters";

/** Everything the front page needs, shared by all visitors for a few seconds. */
export async function home() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 15, expire: 600 });
  // If the database is away the page still loads, with dashes for numbers.
  return { phase: phase(), stats: await stats().catch(() => null) };
}
