// Opens the site as it will look at another moment, in a separate local database.
//   npm run preview:open      January 1, 2027, with made-up sample letters
//   npm run preview:collecting  an empty capsule in December 2026
//   npm run preview:midnight  thirty seconds before the capsule opens
// Never touches the development database, and refuses to run anywhere but localhost.
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { migrate } from "./migrate.mjs";

const WHEN = { collecting: "2026-12-20T12:00:00Z", open: "2027-01-01T09:00:00Z", midnight: "2026-12-31T23:59:30Z" };
const mode = process.argv[2] as keyof typeof WHEN;
if (!WHEN[mode]) throw new Error(`Choose one of: ${Object.keys(WHEN).join(", ")}`);

process.loadEnvFile(".env.local");
const url = new URL(process.env.DATABASE_URL!);
if (!["localhost", "127.0.0.1"].includes(url.hostname)) throw new Error("Previews only run against a local database.");
const admin = postgres(url.href, { max: 1, onnotice: () => {} });
await admin`drop database if exists capsule_preview with (force)`;
await admin`create database capsule_preview`;
await admin.end();
url.pathname = "/capsule_preview";
process.env.DATABASE_URL = url.href;
await migrate(url.href);

const { encrypt, randomId, hashToken, withdrawToken } = await import("../lib/server/crypto.js");
const sql = postgres(url.href, { max: 1 });
const SAMPLES: [string, string | null, string | null, string | null][] = [
  ["[Sample] I finally signed up for the swimming class. If you are reading this, I can float now.", "Ines", "PT", "ambition"],
  ["[Sample] By next year nobody will remember what we argued about in December. I hope they remember the food.", null, "IN", "prediction"],
  ["[Sample] I never told my brother I kept his jacket.\n\nI still have it. It still smells like the shop.", null, "NG", "regret"],
  ["[Sample] There is a bakery on our street that opens at four in the morning. The whole block smells of bread while it is dark. If it has closed by the time this opens, I want somebody to know it was here.", "T.", "TR", "memory"],
  ["[Sample] I promise to call my mother on Sundays.", "Jun", "KR", "promise"],
  ["[Sample] Remember that most people were kind most of the time. It never made the news.", null, null, "humanity"],
  ["[Sample] I want to see snow.", "Wanjiku", "KE", "dream"],
  ["[Sample] My daughter said her first word today and it was “no”. I have never been so proud.", null, "BR", "memory"],
  ["[Sample] I think we will still be waiting for flying cars, and we will still be using the same spreadsheet at work.", "Dev in accounts", "GB", "prediction"],
  ["[Sample] I hope I was brave enough to leave. ".concat("I have written this letter four times and each time I make it sound easier than it is. ".repeat(9)), null, "US", "dream"],
  ["[Sample] أتمنى أن يكون البحر ما زال أزرق.", null, "EG", "dream"],
  ["[Sample] Learn the names of your neighbours. That is the whole letter.", "Marta", "PL", "humanity"],
];
const rows = mode === "collecting" ? [] : SAMPLES;
await sql.unsafe(`create or replace function capsule.clock() returns timestamptz language sql volatile as $$ select '2026-12-20T10:00:00Z'::timestamptz $$`);
for (const [i, [message, name, country, category]] of rows.entries()) {
  const id = randomUUID();
  const { keyId, data } = encrypt("letter", id, JSON.stringify({ name, message }));
  await sql`insert into capsule.letters (id, share_id, slug, idempotency_key, request_mac, ticket_id, token_hash, body, key_id, country, category, status, sealed_at)
    values (${id}, ${randomId(14)}, ${randomId(14)}, ${randomUUID()}, 'sample', ${id}, ${hashToken(withdrawToken(id))}, ${data}, ${keyId}, ${country}, ${category}, 'approved',
      ${new Date(Date.UTC(2026, 11, 14 + Math.floor((i / rows.length) * 17), 9))})`;
}
// From here the database clock runs normally, only shifted.
const ahead = (Date.parse(WHEN[mode]) - Date.now()) / 1000;
await sql.unsafe(`create or replace function capsule.clock() returns timestamptz language sql volatile as $$ select now() + interval '${Math.round(ahead)} seconds' $$`);
await sql.end();

console.log(`\nShowing ${WHEN[mode]}. Stop "npm run dev" first if it is running.\n`);
spawn("npx", ["next", "dev", "-p", process.env.PORT ?? "3000"], {
  stdio: "inherit",
  env: { ...process.env, CAPSULE_TEST_CLOCK: new Date(Date.now() + ahead * 1000).toISOString() },
}).on("exit", (code) => process.exit(code ?? 0));
