import { cachedLetter } from "@/lib/server/cache";
import { ApiError, json, route } from "@/lib/server/http";
import { randomSlug } from "@/lib/server/letters";

export const GET = route(async (req) => {
  const slug = await randomSlug(new URL(req.url).searchParams.get("not"));
  const letter = slug && (await cachedLetter(slug));
  if (!letter) throw new ApiError(404, "empty", "There are no letters to read yet.");
  return json(letter);
});
