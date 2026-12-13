import { shareCard, type Shape } from "@/lib/server/card";
import { ApiError, route } from "@/lib/server/http";
import { shared } from "@/lib/server/letters";

/** The share card. Only real, sealed letters have one. */
export const GET = route(async (req, { params }: RouteContext<"/api/card/[share]">) => {
  const { share } = await params;
  const card = /^[a-z0-9]{14}$/.test(share) ? await shared(share) : null;
  if (!card) throw new ApiError(404, "unknown", "There’s no card here.");
  const q = new URL(req.url).searchParams;
  const shape: Shape = (["story", "wide"] as const).find((s) => s === q.get("shape")) ?? "portrait";
  return shareCard(shape, card, {
    "Cache-Control": "public, max-age=300, s-maxage=3600",
    ...(q.has("download") && { "Content-Disposition": `attachment; filename="time-capsule-${String(card.number).padStart(6, "0")}.png"` }),
  });
});
