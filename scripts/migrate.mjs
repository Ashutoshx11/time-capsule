// Applies db/migrations/*.sql in order, once each.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import postgres from "postgres";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export async function migrate(url) {
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  try {
    await sql`select pg_advisory_lock(20280101)`;
    await sql`create table if not exists public.capsule_migrations (name text primary key, applied_at timestamptz not null default now())`;
    await sql`alter table public.capsule_migrations enable row level security`;
    const done = new Set((await sql`select name from public.capsule_migrations`).map((r) => r.name));
    for (const name of readdirSync("db/migrations").filter((f) => f.endsWith(".sql")).sort()) {
      if (done.has(name)) continue;
      await sql.begin(async (tx) => {
        await tx.unsafe(readFileSync(`db/migrations/${name}`, "utf8"));
        await tx`insert into public.capsule_migrations (name) values (${name})`;
      });
      console.log("applied", name);
    }
  } finally {
    await sql.end();
  }
}

if (process.argv[1]?.endsWith("migrate.mjs")) {
  await migrate(process.env.MIGRATE_DATABASE_URL || process.env.DATABASE_URL);
  console.log("Database is up to date.");
}
