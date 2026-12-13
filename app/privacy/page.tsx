import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Page } from "@/components/page";
import { env } from "@/lib/server/env";

export const metadata: Metadata = {
  title: "Privacy and how it works",
  description: "What The Internet's Time Capsule keeps, who can read it before it opens, and how to take your letter back.",
  alternates: { canonical: "/privacy" },
};

const H = ({ children }: { children: React.ReactNode }) => <h2 className="pt-8 font-fell text-[2rem] leading-tight text-ivory italic">{children}</h2>;

export default function Privacy() {
  return (
    <Page
      title={
        <>
          What we keep, <em>and who can see it</em>
        </>
      }
      lead="You’re trusting us with something personal, so this page is plain about it."
    >
      <div className="mt-14 max-w-[40rem] space-y-5 text-[1.12rem] leading-[1.7] text-ivory/80">
        <H>The short version</H>
        <p>
          Letters are accepted until January 1, 2027, 00:00 UTC. Until that moment they stay closed. Then every letter that has passed
          review becomes public, for anyone to read. Letters sealed in the last hours may take a little longer to be reviewed. Don’t write anything you wouldn’t want strangers to see.
        </p>
        <H>Who can read your letter before it opens</H>
        <p>
          Visitors can’t. The site doesn’t send sealed letters to anybody’s browser, and the database refuses to list them before
          opening day.
        </p>
        <p>
          The people who run this site can. Letters are encrypted while they’re stored, which protects them if the database or a backup
          leaks, but we hold the keys. Reviewers read letters to check that they’re safe to publish, and every time they do, it’s
          recorded. This is not end-to-end encryption, and we won’t pretend that it is. We may also have to hand over data if the law
          requires it.
        </p>
        <H>What we store</H>
        <ul className="list-disc space-y-3 pl-5 marker:text-amber">
          <li>Your letter, and the name, kind and country if you filled them in. The letter and name are encrypted.</li>
          <li>The moment it was sealed. We only ever show the date.</li>
          <li>A fingerprint of your private key. We can check a key, but we can’t look yours up for you.</li>
          <li>
            Your email address, only if you asked to be told about opening day. It’s encrypted with a different key, in a separate table
            with no link to any letter. We delete it within 30 days of writing to you, or within about 30 days if you never confirm it.
          </li>
          <li>
            For a day or two, a scrambled form of your internet address, to stop one person from flooding the capsule. It isn’t linked to
            your letter. If you report a letter, we keep it with the report. Our hosting company may keep its own short-term logs, as every website does.
          </li>
        </ul>
        <p>
          Your unfinished draft is kept on your own device. There are no accounts, no adverts and no tracking, and the globe only ever
          knows the country you told us.
        </p>
        <H>Your number stays separate from your words</H>
        <p>
          Your share card shows a capsule number. When letters open, we don’t show those numbers next to them, so nobody can use your
          card to work out which letter is yours.
        </p>
        <H>Review</H>
        <p>
          A person reviews each letter before it’s published. We don’t publish hate, threats, sexual content, adverts, or details that
          identify someone else. Letters that don’t pass stay closed. Once the capsule is open, anyone can report a letter, and one that’s reported
          several times is taken down until we’ve looked at it.
        </p>
        <H>Taking it back</H>
        <p>
          <Link href="/my-letter" className="quiet-link text-ivory">
            Use your private key
          </Link>{" "}
          to erase your letter whenever you like, before or after opening day. Your words, name, country and kind are deleted straight
          away. All that stays is the empty capsule number. Encrypted backups can hold a copy for up to 35 days until they’re
          replaced. After opening day, other people may have already copied what you wrote, and we can’t undo that.
        </p>
        <H>Age</H>
        <p>You need to be 16 or older to leave a letter.</p>
        <Suspense>
          <Helpers />
        </Suspense>
      </div>
    </Page>
  );
}

async function Helpers() {
  await connection(); // Depends on how this copy of the site is set up.
  const helpers = [
    "a hosting company and a database company, which store the encrypted letters",
    env.mail === "resend" && "Resend, which delivers opening-day emails",
    env.turnstileSecret && "Cloudflare Turnstile, which checks that a person is submitting",
  ].filter(Boolean);
  return (
    <>
      <H>Who helps us run it</H>
      <p>We use {new Intl.ListFormat("en", { type: "conjunction" }).format(helpers as string[])}. We don’t sell or share anything else.</p>
      {env.contact && (
        <>
          <H>Ask us something</H>
          <p>
            Write to{" "}
            <a href={`mailto:${env.contact}`} className="quiet-link text-ivory">
              {env.contact}
            </a>
            . If a letter in the capsule puts you at risk, tell us and we’ll look straight away.
          </p>
        </>
      )}
    </>
  );
}
