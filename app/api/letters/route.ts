import { categoryKeys, countryCodes, letterInput, type Receipt } from "@/lib/letter";
import { env } from "@/lib/server/env";
import { body, json, route } from "@/lib/server/http";
import { archive, replay, requireCollecting, seal } from "@/lib/server/letters";
import { limit } from "@/lib/server/limit";
import { subscribe } from "@/lib/server/notify";
import { checkTicket, checkTurnstile } from "@/lib/server/ticket";

export const POST = route(async (req) => {
  const input = await body(req, letterInput);

  // A retry after a dropped connection gets the same receipt, not a second letter.
  // This comes before the date check: a letter sealed at 23:59:59 stays sealed.
  const before = await replay(input.idempotencyKey, input);
  if (before) return json({ ...before, email: "none" } satisfies Receipt);
  requireCollecting();

  // Schools, offices and phone networks share addresses, so this is generous.
  await limit(req, "letter", 20, 3600);
  const ticketId = checkTicket(input.ticket, input.nonce);
  await checkTurnstile(input.turnstile);
  const saved = await seal(input, input.idempotencyKey, ticketId);

  let email: Receipt["email"] = "none";
  if (input.email && env.mail) {
    // The letter is already safe. A mail problem must not look like a lost letter.
    email = await subscribe(input.email).then(
      () => "check-inbox" as const,
      () => "failed" as const,
    );
  }
  return json({ ...saved, email } satisfies Receipt, { status: 201 });
});

export const GET = route(async (req) => {
  const q = new URL(req.url).searchParams;
  const country = q.get("country");
  const category = q.get("category");
  const page = await archive({
    country: country && countryCodes.includes(country) ? country : null,
    category: categoryKeys.find((c) => c === category) ?? null,
    after: q.get("after"),
  });
  return json(page, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } });
});
