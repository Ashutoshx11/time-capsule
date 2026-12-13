import { cachedLetter } from "@/lib/server/cache";
import { requireOpen } from "@/lib/server/letters";
import { ApiError, json, route } from "@/lib/server/http";

export const GET = route(async (_req, { params }: RouteContext<"/api/letters/[slug]">) => {
  requireOpen();
  const { slug } = await params;
  const letter = /^[a-z0-9]{14}$/.test(slug) ? await cachedLetter(slug) : null;
  if (!letter) throw new ApiError(404, "gone", "That letter isn't here any more.");
  return json(letter);
});
