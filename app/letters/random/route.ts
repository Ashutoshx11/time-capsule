import { randomSlug } from "@/lib/server/letters";

/** A link that opens a different letter every time. Works without JavaScript. */
export async function GET(req: Request) {
  const slug = await randomSlug(new URL(req.url).searchParams.get("not")).catch(() => null);
  return new Response(null, { status: 307, headers: { Location: slug ? `/letters/${slug}` : "/", "Cache-Control": "no-store" } });
}
