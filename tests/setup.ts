import { randomBytes } from "node:crypto";
import { afterAll, beforeEach, vi } from "vitest";
import { db } from "@/lib/server/db";
import { setTestClock } from "@/lib/server/clock";
import { forgetStats } from "@/lib/server/letters";

const sent = vi.hoisted(() => [] as { to: string; text: string; subject: string }[]);
vi.mock("@/lib/server/mail", () => ({ send: vi.fn(async (m) => void sent.push(m)) }));
export const outbox = sent;

process.env.CAPSULE_SECRET = "test-secret-".repeat(4);
process.env.LETTER_KEYS = `k1:${randomBytes(32).toString("base64")}`;
process.env.EMAIL_KEYS = `k1:${randomBytes(32).toString("base64")}`;

/** Moves the app's clock and the database's clock together. */
export async function travel(iso: string) {
  setTestClock(iso);
  await dbClock(iso);
}
export const dbClock = (iso: string) =>
  db().unsafe(`create or replace function capsule.clock() returns timestamptz language sql volatile as $$ select '${iso}'::timestamptz $$`);

beforeEach(async () => {
  await db()`truncate capsule.letters, capsule.notify, capsule.reports, capsule.rate_limits, capsule.keeper_log restart identity cascade`;
  sent.length = 0;
  forgetStats();
  await travel("2026-12-20T12:00:00Z");
});
afterAll(() => db().end());
