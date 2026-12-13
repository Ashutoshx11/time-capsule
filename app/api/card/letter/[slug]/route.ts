import { countryName } from "@/lib/letter";
import { cachedLetter } from "@/lib/server/cache";
import { letterCard } from "@/lib/server/card";
import { requireOpen } from "@/lib/server/letters";
import { ApiError, route } from "@/lib/server/http";

/** Preview picture for one public letter. Refused, like every read, until opening day. */
export const GET = route(async (_req, { params }: RouteContext<"/api/card/letter/[slug]">) => {
  requireOpen();
  const { slug } = await params;
  const letter = /^[a-z0-9]{14}$/.test(slug) ? await cachedLetter(slug) : null;
  if (!letter) throw new ApiError(404, "gone", "That letter isn't here any more.");
  const from = [letter.name ?? "Someone", letter.country && countryName(letter.country)].filter(Boolean).join(", ");
  return letterCard({ message: letter.message, from, day: letter.day });
});
