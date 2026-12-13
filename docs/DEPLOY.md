# Going live, and opening day

## 1. Before anything else: the keys

`LETTER_KEYS` decrypts every letter. If it's lost, every letter is lost, and nobody can help.

Generate production secrets on your own machine. Don't reuse the ones in `.env.local`.

```bash
echo "CAPSULE_SECRET=$(openssl rand -base64 48)"
echo "LETTER_KEYS=k1:$(openssl rand -base64 32)"
echo "EMAIL_KEYS=k1:$(openssl rand -base64 32)"
echo "KEEPER_PASSWORD=$(openssl rand -base64 18)"
echo "CRON_SECRET=$(openssl rand -base64 24)"
echo "BACKUP_PASSPHRASE=$(openssl rand -base64 32)"
```

- [ ] Saved in a password manager
- [ ] Printed on paper, in a place that isn't your home
- [ ] A second person you trust knows how to get to them

Don't keep the keys and the backups in the same place.

**Rotating:** put a new key in front, `LETTER_KEYS=k2:…,k1:…`. New letters use `k2`. Keep `k1` for as long as any letter uses it. Don't change `CAPSULE_SECRET` while letters are being accepted: a person retrying a lost submission would be told it's a conflict.

## 2. Database

Any Postgres 15+ works. On Supabase:

1. Create a project in the same region as the site.
2. `MIGRATE_DATABASE_URL="<direct connection>" npm run migrate`
3. Use the **transaction pooler** string (port 6543) as `DATABASE_URL`.

Everything is in a private `capsule` schema with row level security on and no policies, so Supabase's public API can't reach it. Don't add `capsule` to "Exposed schemas".

Free Supabase projects pause when they're idle and have no backups. Use a paid plan, at least until the rush is over.

## 3. Site

On Vercel: import the repository and set these.

| Variable | |
|---|---|
| `DATABASE_URL` | pooled string |
| `NEXT_PUBLIC_SITE_URL` | `https://your-domain`. It's printed on share cards, so set it **before** building |
| `CAPSULE_SECRET` `LETTER_KEYS` `EMAIL_KEYS` `KEEPER_PASSWORD` `CRON_SECRET` | from step 1 |
| `CONTACT_EMAIL` | shown on the privacy page. People need a way to reach you |
| `CLIENT_IP_HEADER` | `x-real-ip` on Vercel, `cf-connecting-ip` behind Cloudflare |
| `RESEND_API_KEY` `EMAIL_FROM` | optional. Without them the email fields are hidden |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` `TURNSTILE_SECRET_KEY` | optional, recommended if it spreads |

If you host it yourself, put it behind a proxy that **overwrites** the IP header. Otherwise visitors can fake it and get around the limits.

Then check the live site:

- [ ] Seal a letter, then withdraw it with its key
- [ ] `curl -i https://your-domain/api/letters` says `423`
- [ ] Paste the link into a chat and look at the preview
- [ ] Sign in at `/keeper`
- [ ] Confirm one reminder email to yourself
- [ ] Have someone who knows the law where you live read the privacy page. You're publishing strangers' words and storing email addresses

## 4. Backups

```bash
BACKUP_DATABASE_URL="<direct connection>" BACKUP_PASSPHRASE="…" BACKUP_DIR=/somewhere npm run backup
```

Run it daily, and every few hours from December 30, from a machine that isn't the database host, and copy the files to a second provider. They're encrypted before they touch the disk, and files older than 35 days are deleted. The privacy page promises that, so give your provider's own backups the same limit.

Before launch, and again in the last week, prove one works. This restores it locally and decrypts every letter:

```bash
BACKUP_PASSPHRASE="…" LETTER_KEYS="k1:…" npm run backup:check -- backups/capsule-….dump.gpg
```

A restored backup can bring back letters that people erased after it was taken. After a real restore, tell people on the site and ask them to withdraw again.

Take one extra backup right after midnight on January 1. From then on only withdrawals, reviews and reports change anything.

## 5. Review

**Only letters you approve are published.** Anything still waiting at midnight stays closed until you approve it, and then appears straight away.

- `/keeper` shows 20 at a time, and letters flagged by the built-in checks come first. Those checks run on your server and only understand some English. They sort the queue; they don't decide anything.
- Plan for it. At 10 seconds a letter, 10,000 letters take about 28 hours, and there is no quiet year to catch up in. Review every day, so that only the last evening is left over.
- If someone writes about hurting themselves, remember that letters are anonymous and you can't reach them. The writing page already shows them findahelpline.com. Decide in advance how you'll handle threats against other people.
- Once open, a letter with four open reports hides itself until you look at it. Check "Reported" several times on the first day, then daily.

## 6. If it spreads

- The front page is static and refreshes itself every 15 seconds. Live numbers are cached for 10 seconds at the edge, so a million readers cost the database almost nothing.
- Only sealing a letter writes to the database. Start with `DATABASE_POOL_SIZE=5` per server and raise the database size first if it struggles.
- If bots arrive, turn on Turnstile. Each connection can also seal at most 20 letters an hour (`app/api/letters/route.ts`).
- Expect two rushes: people writing on December 31, and everybody coming back at midnight. Don't deploy that day.

## 7. Midnight

January 1, 2027, 00:00 UTC. That is 5:30 in the morning in India, 1 in the morning in Paris, and 7 in the evening on December 31 in New York.

Nothing needs to be deployed. Submissions are refused by the app and by the database, approved letters become readable, and open pages change by themselves within a few seconds. `npm run preview:midnight` shows it on your machine.

`/api/cron` sends the reminder emails. It can run as often as you like without writing to anyone twice. `vercel.json` calls it once a day, just after midnight, which is enough for a few hundred addresses. If you have more, have any scheduler call it every 5 minutes that day:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://your-domain/api/cron
```

Check your email provider's daily limit a week before.

| When | What |
|---|---|
| Every day until then | Review letters. Check that the backup ran |
| December 28 | `npm run preview:midnight`. Check database size, billing and email limits |
| December 31 | Review until the end. Don't deploy |
| Midnight UTC | Be awake. Open a letter. Review what came in during the last hours |
| January 1 to 3 | Watch "Reported" |

## 8. Afterwards

People will come back for their letters, so keep the site up for at least two years. Renew the domain with auto-renew, keep the backups running, and update dependencies every few months. When traffic is gone, export the approved letters to static pages and offer them to the Internet Archive.

If you can't keep it going, hand it to someone or tell people before you close it. Don't let it just go dark.
