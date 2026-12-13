import "server-only";
import { decrypt, mac, same } from "./crypto";
import { db } from "./db";
import { env } from "./env";
import { ApiError } from "./http";
import { forgetStats } from "./letters";

/** The review desk. One shared password, short sessions, and a log of every action. */

export const COOKIE = "keeper";
const HOURS = 8;

// Built from the password too, so changing it signs everyone out.
const sign = (expires: number) => mac("keeper", `${expires}:${env.keeperPassword}`);

export function login(password: string) {
  if (!env.keeperPassword) throw new ApiError(503, "no_keeper", "Set KEEPER_PASSWORD (16 characters or more) to use this page.");
  if (!same(password, env.keeperPassword)) throw new ApiError(401, "password", "That’s not the password.");
  const expires = Date.now() + HOURS * 3600_000;
  return `${expires}.${sign(expires)}`;
}

export const sessionCookie = (value: string) =>
  `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${value ? HOURS * 3600 : 0}${env.production ? "; Secure" : ""}`;

export function isKeeper(session: string | undefined) {
  const [expires, signature] = session?.split(".") ?? [];
  return !!env.keeperPassword && !!signature && Number(expires) > Date.now() && same(signature, sign(Number(expires)));
}

export function requireKeeper(req: Request) {
  const cookie = req.headers.get("cookie")?.match(/(?:^|;\s*)keeper=([^;]*)/)?.[1];
  if (!isKeeper(cookie)) throw new ApiError(401, "signed_out", "Please sign in again.");
}

const log = (action: string, letterId: string | null, detail: string | null) =>
  db()`insert into capsule.keeper_log (action, letter_id, detail) values (${action}, ${letterId}, ${detail})`;

export const TABS = ["waiting", "reported", "approved", "rejected"] as const;
export type Tab = (typeof TABS)[number];
export type DeskLetter = {
  id: string;
  number: number;
  name: string | null;
  message: string;
  country: string | null;
  category: string | null;
  flags: string[];
  status: string;
  reports: { reason: string; detail: string | null }[];
};
export type Desk = { letters: DeskLetter[]; counts: Record<Tab, number> };

const BATCH = 20;

export async function desk(tab: Tab, after = 0): Promise<Desk> {
  const sql = db();
  const open = sql`exists (select 1 from capsule.reports r where r.letter_id = l.id and not r.resolved)`;
  const where = {
    waiting: sql`l.status = 'pending' and not ${open}`,
    reported: sql`l.status in ('pending', 'approved') and ${open}`,
    approved: sql`l.status = 'approved'`,
    rejected: sql`l.status = 'rejected'`,
  }[tab];
  // Flagged letters come first in the queue. The other lists run newest first.
  const [rows, [counts]] = await Promise.all([
    tab === "waiting" || tab === "reported"
      ? sql`select l.* from capsule.letters l where ${where} order by (l.flags <> '{}') desc, l.number limit ${BATCH} offset ${after}`
      : sql`select l.* from capsule.letters l where ${where} order by l.reviewed_at desc nulls last, l.number desc limit ${BATCH} offset ${after}`,
    sql`select
        count(*) filter (where l.status = 'pending' and not ${open})::int as waiting,
        count(*) filter (where l.status in ('pending', 'approved') and ${open})::int as reported,
        count(*) filter (where l.status = 'approved')::int as approved,
        count(*) filter (where l.status = 'rejected')::int as rejected
      from capsule.letters l`,
  ]);
  const reports = rows.length
    ? await sql`select letter_id, reason, detail from capsule.reports where not resolved and letter_id in ${sql(rows.map((r) => r.id as string))}`
    : [];
  if (rows.length) await log("read", null, `${tab}: ${rows.map((r) => `#${r.number}`).join(" ")}`);
  return {
    counts: counts as unknown as Desk["counts"],
    letters: rows.map((r) => ({
      id: r.id,
      number: Number(r.number),
      ...(JSON.parse(decrypt("letter", r.id, r.key_id, r.body)) as { name: string | null; message: string }),
      country: r.country,
      category: r.category,
      flags: r.flags,
      status: r.status,
      reports: reports.filter((x) => x.letter_id === r.id).map((x) => ({ reason: x.reason, detail: x.detail })),
    })),
  };
}

export async function decide(ids: string[], status: "approved" | "rejected" | "pending") {
  const sql = db();
  const done = await sql.begin(async (tx) => {
    // Approving a reported letter clears it, so the same reports can't take it down again.
    const rows = await tx`
      update capsule.letters l
      set status = ${status},
          reviewed_at = ${status === "pending" ? null : tx`now()`},
          cleared = case
            when ${status} = 'approved' then l.cleared or exists (select 1 from capsule.reports r where r.letter_id = l.id)
            else false end
      where id in ${tx(ids)} and status <> 'withdrawn'
      returning id`;
    if (status !== "pending" && rows.length) {
      await tx`update capsule.reports set resolved = true where letter_id in ${tx(rows.map((r) => r.id as string))}`;
    }
    for (const r of rows) await tx`insert into capsule.keeper_log (action, letter_id) values (${status}, ${r.id})`;
    return rows.length;
  });
  forgetStats();
  return done;
}
