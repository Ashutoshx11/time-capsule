// Decrypts every stored letter and reports how many work. Prints no contents.
import { existsSync } from "node:fs";
import postgres from "postgres";
import { decrypt } from "../lib/server/crypto.js";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
let good = 0;
const bad: number[] = [];
for await (const rows of sql`select id, number, key_id, body from capsule.letters where body is not null order by number`.cursor(500)) {
  for (const r of rows) {
    try {
      JSON.parse(decrypt("letter", r.id, r.key_id, r.body));
      good++;
    } catch {
      bad.push(Number(r.number));
    }
  }
}
await sql.end();
console.log(`${good} letters can be read.${bad.length ? ` ${bad.length} can't: ${bad.slice(0, 20).join(", ")}` : ""}`);
process.exit(bad.length ? 1 : 0);
