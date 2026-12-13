import "server-only";
import { randomUUID } from "node:crypto";
import type { Category, LetterInput, OpenLetter, Receipt, Stats } from "../letter";
import { screen } from "../screen";
import { now, phase } from "./clock";
import { decrypt, encrypt, hashToken, mac, randomId, same, withdrawToken } from "./crypto";
import { db, pgCode, pgConstraint } from "./db";
import { ApiError } from "./http";

const day = (d: Date | string) => (typeof d === "string" ? d : d.toISOString()).slice(0, 10);
export const sealedError = () => new ApiError(403, "closed", "The capsule opened on January 1, 2027. It isn't taking new letters.");

export function requireCollecting() {
  if (phase() !== "collecting") throw sealedError();
}

type Content = Pick<LetterInput, "message" | "name" | "country" | "category">;
type Saved = Omit<Receipt, "email">;

const fingerprint = (c: Content) => mac("request", JSON.stringify([c.message, c.name, c.country, c.category]));

/** If this exact submission was already sealed, returns its original receipt. */
export async function replay(key: string, content: Content): Promise<Saved | null> {
  const [row] = await db()`
    select id, number, share_id, sealed_at, request_mac from capsule.letters where idempotency_key = ${key}`;
  if (!row) return null;
  if (!same(row.request_mac, fingerprint(content))) {
    throw new ApiError(409, "conflict", "This letter was already sealed with different words. Start a new one to write again.");
  }
  return { number: Number(row.number), shareId: row.share_id, sealedOn: day(row.sealed_at), withdrawToken: withdrawToken(row.id) };
}

export async function seal(content: Content, key: string, ticketId: string): Promise<Saved> {
  requireCollecting();
  const id = randomUUID();
  const token = withdrawToken(id);
  const { keyId, data } = encrypt("letter", id, JSON.stringify({ name: content.name, message: content.message }));
  const flags = screen(`${content.name ?? ""}\n${content.message}`);
  try {
    const [row] = await db()`
      insert into capsule.letters
        (id, share_id, slug, idempotency_key, request_mac, ticket_id, token_hash, body, key_id, country, category, flags)
      values
        (${id}, ${randomId(14)}, ${randomId(14)}, ${key}, ${fingerprint(content)}, ${ticketId}, ${hashToken(token)},
         ${data}, ${keyId}, ${content.country}, ${content.category}, ${flags})
      on conflict (idempotency_key) do nothing
      returning number, share_id, sealed_at`;
    if (row) {
      return { number: Number(row.number), shareId: row.share_id, sealedOn: day(row.sealed_at), withdrawToken: token };
    }
  } catch (e) {
    if (pgCode(e) === "CAP01") throw sealedError();
    if (pgCode(e) !== "23505" || pgConstraint(e) !== "letters_ticket_id_key") throw e;
    // Two copies of one request can also collide on the ticket first.
    const twin = await replay(key, content);
    if (twin) return twin;
    throw new ApiError(400, "ticket", "We couldn't verify this letter. Please try sealing it again.");
  }
  return (await replay(key, content))!;
}

/** What a share card may say: the number and the day, nothing else. */
export async function shared(shareId: string) {
  const [row] = await db()`
    select number, sealed_at from capsule.letters
    where share_id = ${shareId} and status in ('pending', 'approved')`;
  return row ? { number: Number(row.number), sealedOn: day(row.sealed_at) } : null;
}

export async function lookup(token: string) {
  const [row] = await db()`
    select number, sealed_at, status, slug from capsule.letters where token_hash = ${hashToken(token)}`;
  if (!row) throw new ApiError(404, "unknown_key", "No letter matches that key. Check it and try again.");
  return {
    number: Number(row.number),
    sealedOn: day(row.sealed_at),
    status: row.status as "pending" | "approved" | "rejected" | "withdrawn",
    slug: phase() === "open" && row.status === "approved" ? (row.slug as string) : null,
  };
}

/** Destroys the words and everything the author told us. Keeps only the number. */
export async function withdraw(token: string) {
  const [row] = await db()`
    update capsule.letters
    set status = 'withdrawn', body = null, key_id = null, country = null, category = null, flags = '{}'
    where token_hash = ${hashToken(token)} and status <> 'withdrawn'
    returning number, slug`;
  if (!row) return { ...(await lookup(token)), slug: null };
  forgetStats();
  return { number: Number(row.number), status: "withdrawn" as const, slug: row.slug as string };
}

// One query per server every few seconds, however many people are watching.
let memo: { at: number; value: Promise<Omit<Stats, "now">> } | null = null;
export const forgetStats = () => void (memo = null);

async function countLetters() {
  const rows = await db()`
    select country, count(*)::int as n from capsule.letters
    where status in ('pending', 'approved') group by country`;
  const countries: Record<string, number> = {};
  let total = 0;
  for (const r of rows) {
    total += r.n;
    if (r.country) countries[r.country] = r.n;
  }
  return { total, countries };
}

export async function stats(): Promise<Stats> {
  if (!memo || Date.now() - memo.at > 5000) {
    const value = countLetters();
    memo = { at: Date.now(), value };
    value.catch(forgetStats);
  }
  return { ...(await memo.value), now: now() };
}

// Reading. These only ever touch capsule.open_letters, which the database
// keeps empty until opening day. The check here is the second lock.

export function requireOpen() {
  if (phase() !== "open") throw new ApiError(423, "sealed", "The capsule is sealed until January 1, 2027.");
}

function unseal(row: Record<string, unknown>): OpenLetter {
  const { name, message } = JSON.parse(decrypt("letter", row.id as string, row.key_id as string, row.body as Uint8Array));
  return {
    slug: row.slug as string,
    name,
    message,
    country: row.country as string | null,
    category: row.category as Category | null,
    day: day(row.sealed_day as Date),
  };
}

export async function readLetter(slug: string): Promise<OpenLetter | null> {
  requireOpen();
  const [row] = await db()`select * from capsule.open_letters where slug = ${slug}`;
  return row ? unseal(row) : null;
}

export async function randomSlug(except?: string | null): Promise<string | null> {
  requireOpen();
  const from = randomId(14);
  const not = except ?? "";
  const [row] = await db()`
    (select slug, 0 as lap from capsule.open_letters where slug >= ${from} and slug <> ${not} order by slug limit 1)
    union all
    (select slug, 1 as lap from capsule.open_letters where slug < ${from} and slug <> ${not} order by slug limit 1)
    order by lap limit 1`;
  if (row) return row.slug;
  // When it is the only one, the same letter again is better than none.
  return except ? randomSlug() : null;
}

export const PAGE = 18;

export async function archive(f: { country?: string | null; category?: string | null; after?: string | null }) {
  requireOpen();
  const sql = db();
  const [afterDay, afterSlug] = f.after?.match(/^(\d{4}-\d\d-\d\d)_([a-z0-9]{14})$/)?.slice(1) ?? [];
  const rows = await sql`
    select * from capsule.open_letters
    where true
      ${f.country ? sql`and country = ${f.country}` : sql``}
      ${f.category ? sql`and category = ${f.category}` : sql``}
      ${afterDay ? sql`and (sealed_day, slug) > (${afterDay}::date, ${afterSlug})` : sql``}
    order by sealed_day, slug limit ${PAGE + 1}`;
  const letters = rows.slice(0, PAGE).map(unseal);
  const last = letters.at(-1);
  return { letters, next: rows.length > PAGE && last ? `${last.day}_${last.slug}` : null };
}

/** Countries and categories that have something to read. */
export async function shelves() {
  requireOpen();
  const sql = db();
  const [countries, categories] = await Promise.all([
    sql`select country as key, count(*)::int as n from capsule.open_letters where country is not null group by 1 order by 2 desc, 1`,
    sql`select category as key, count(*)::int as n from capsule.open_letters where category is not null group by 1 order by 2 desc, 1`,
  ]);
  const plain = (rows: Iterable<unknown>) => Array.from(rows as Iterable<{ key: string; n: number }>, ({ key, n }) => ({ key, n }));
  return { countries: plain(countries), categories: plain(categories) };
}

const HIDE_AFTER = 4;

/** Enough separate reports take a letter down until a keeper looks at it. */
export async function report(slug: string, reason: string, detail: string | null, reporter: string) {
  requireOpen();
  const sql = db();
  const [letter] = await sql`select id from capsule.open_letters where slug = ${slug}`;
  if (!letter) throw new ApiError(404, "gone", "That letter isn't here any more.");
  await sql`
    insert into capsule.reports (letter_id, reason, detail, reporter_mac)
    values (${letter.id}, ${reason}, ${detail}, ${reporter}) on conflict do nothing`;
  const hidden = await sql`
    update capsule.letters set status = 'pending'
    where id = ${letter.id} and status = 'approved' and not cleared
      and (select count(*) from capsule.reports where letter_id = ${letter.id} and not resolved) >= ${HIDE_AFTER}
    returning id`;
  return { hidden: hidden.length > 0 };
}
