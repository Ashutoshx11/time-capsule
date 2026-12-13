import { json, route } from "@/lib/server/http";
import { stats } from "@/lib/server/letters";

export const GET = route(async (req) => {
  void req.headers; // Runs per request. The CDN below is the cache.
  return json(await stats(), { headers: { "Cache-Control": "public, max-age=0, s-maxage=10, stale-while-revalidate=20" } });
});
