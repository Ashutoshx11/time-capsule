// Creates .env.local with fresh random secrets. Never overwrites an existing file.
import { existsSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

const path = ".env.local";
if (existsSync(path)) {
  console.log(`${path} already exists, leaving it alone.`);
} else {
  const key = () => randomBytes(32).toString("base64");
  const word = () => randomBytes(18).toString("base64url");
  writeFileSync(
    path,
    `DATABASE_URL=postgres://capsule:capsule@127.0.0.1:54328/capsule
NEXT_PUBLIC_SITE_URL=http://localhost:3000
CAPSULE_SECRET=${randomBytes(48).toString("base64url")}
LETTER_KEYS=k1:${key()}
EMAIL_KEYS=k1:${key()}
KEEPER_PASSWORD=${word()}
CRON_SECRET=${word()}
`,
    { mode: 0o600 },
  );
  console.log(`Wrote ${path} with new secrets.`);
}
