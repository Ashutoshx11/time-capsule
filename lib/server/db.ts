import "server-only";
import postgres from "postgres";
import { env } from "./env";

type Sql = postgres.Sql;
const g = globalThis as unknown as { __capsuleSql?: Sql };

/** Created on first use, so the site can be built without a database. */
export function db(): Sql {
  return (g.__capsuleSql ??= postgres(env.databaseUrl, {
    max: Number(process.env.DATABASE_POOL_SIZE ?? 5),
    idle_timeout: 20,
    connect_timeout: 8,
    // Transaction-mode poolers (Supabase, PgBouncer) do not keep prepared statements.
    prepare: false,
    onnotice: () => {},
  }));
}

export const pgCode = (e: unknown) => (e as { code?: string } | null)?.code;
export const pgConstraint = (e: unknown) => (e as { constraint_name?: string } | null)?.constraint_name;
