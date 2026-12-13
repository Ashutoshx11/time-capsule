import "server-only";
import { randomBytes } from "node:crypto";
import { decrypt, encrypt, mac, sha256 } from "./crypto";
import { db } from "./db";
import { env } from "./env";
import { send } from "./mail";
import { phase } from "./clock";

const unsubscribeUrl = (token: string) => `${env.siteUrl}/api/notify/leave?t=${token}`;

/**
 * Saves an address and asks its owner to confirm. The answer is the same
 * whether or not the address was already here, so nobody can probe for it.
 */
export async function subscribe(email: string) {
  if (!env.mail) throw new Error("Email is not set up.");
  const address = email.trim().toLowerCase();
  const emailMac = mac("email", address);
  const token = randomBytes(24).toString("base64url");
  const { keyId, data } = encrypt("email", emailMac, address);
  const [row] = await db()`
    insert into capsule.notify (email, key_id, email_mac, token_hash)
    values (${data}, ${keyId}, ${emailMac}, ${sha256(token)})
    on conflict (email_mac) do update set token_hash = excluded.token_hash
      where not capsule.notify.confirmed
    returning id`;
  if (!row) return; // Already confirmed.
  await send({
    to: address,
    subject: "Confirm: tell me when the capsule opens",
    text: `Someone, hopefully you, asked to be told when The Internet's Time Capsule opens.

Confirm here:
${env.siteUrl}/notify?t=${token}

We'll write once, on January 1, 2027, and then delete your address.
If this wasn't you, ignore this email and we'll forget you within 30 days.`,
  });
}

export async function confirm(token: string) {
  const rows = await db()`update capsule.notify set confirmed = true where token_hash = ${sha256(token)} returning id`;
  return rows.length > 0;
}

export async function leave(token: string) {
  await db()`delete from capsule.notify where token_hash = ${sha256(token)}`;
}

/**
 * Sends opening-day emails in batches until the time budget runs out. Rows are
 * claimed before sending, so two runs at once never write to someone twice.
 */
export async function sendOpeningMail(budgetMs = 45_000) {
  if (phase() !== "open" || !env.mail) return { sent: 0, failed: 0 };
  const until = Date.now() + budgetMs;
  let sent = 0;
  let failed = 0;
  while (Date.now() < until) {
    const batch = await db()`
      update capsule.notify set notified_at = now()
      where id in (
        select id from capsule.notify where confirmed and notified_at is null
        order by id limit 20 for update skip locked
      ) returning id, email, key_id, email_mac`;
    if (!batch.length) break;
    for (const row of batch) {
      const token = randomBytes(24).toString("base64url");
      try {
        await db()`update capsule.notify set token_hash = ${sha256(token)} where id = ${row.id}`;
        await send({
          to: decrypt("email", row.email_mac, row.key_id, row.email),
          subject: "The capsule is open",
          unsubscribe: unsubscribeUrl(token),
          text: `Last year, the internet left some words behind.

Today you can read them:
${env.siteUrl}

If you left a letter and kept your private key, you can find it here:
${env.siteUrl}/my-letter

This is the only email we'll send. Your address will be deleted within 30 days.
To remove it now: ${env.siteUrl}/notify?leave=${token}`,
        });
        sent++;
      } catch (e) {
        failed++;
        console.error("[mail]", e instanceof Error ? e.message : "failed");
        await db()`update capsule.notify set notified_at = null where id = ${row.id}`;
      }
    }
    if (failed > 20) break;
  }
  return { sent, failed };
}

export async function housekeeping() {
  await db()`delete from capsule.rate_limits where expires_at < now()`;
  await db()`delete from capsule.notify
    where (not confirmed and created_on < (capsule.clock() at time zone 'UTC')::date - 30)
       or notified_at < now() - interval '30 days'`;
}
