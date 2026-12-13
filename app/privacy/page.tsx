import type { Metadata } from "next";
import { Page } from "@/components/page";

export const metadata: Metadata = {
  title: "How the lock works",
  description: "Why nobody can open a letter early, what we can see, and what you should know before you send one.",
  alternates: { canonical: "/privacy" },
};

const H = ({ children }: { children: React.ReactNode }) => <h2 className="pt-8 font-fell text-[2rem] leading-tight text-ivory italic">{children}</h2>;

export default function Privacy() {
  return (
    <Page
      title={
        <>
          How the lock works, <em>and what we see</em>
        </>
      }
      lead="The short answer to the second part is: nothing you write."
    >
      <div className="mt-14 max-w-[40rem] space-y-5 text-[1.12rem] leading-[1.7] text-ivory/80">
        <H>Where your letter goes</H>
        <p>
          Into the link, and nowhere else. Your letter is encrypted in your own browser, and the result becomes the part of the link after
          the # sign. Browsers don’t send that part to websites, so it never reaches us. We have no database and no accounts.
        </p>
        <H>Why nobody can open it early</H>
        <p>
          It’s locked with{" "}
          <a className="quiet-link text-ivory" href="https://docs.drand.love/docs/timelock-encryption" target="_blank" rel="noreferrer">
            timelock encryption
          </a>
          . A public network called drand, run together by many separate organisations, releases a new signature every three seconds. Your
          letter is locked to the one that will be released at midnight on January 1. Before then that signature doesn’t exist, so the letter can’t be
          opened by the reader, by you or by us. The lock would only fail if most of those organisations secretly worked together, or if
          somebody broke the mathematics behind it.
        </p>
        <p>Midnight means midnight where you were when you sealed it. Someone in another time zone sees the same moment in their own time.</p>
        <H>What can be seen</H>
        <ul className="list-disc space-y-3 pl-5 marker:text-amber">
          <li>The two names are written on the outside, so anyone with the link can read them straight away.</li>
          <li>After it opens, anyone with the link can read the letter. If you send it through a chat or an email, that app has the link too.</li>
          <li>When a letter opens, your browser asks drand for the key. They see an internet address asking for a public key, and nothing about your letter.</li>
          <li>Our hosting company keeps short-term visitor logs, as every website does. There are no adverts and no tracking.</li>
        </ul>
        <H>What stays on your device</H>
        <p>
          Your unfinished letter, and the links under “Your letters”. On a shared computer, remove them when you’re done. Once a letter is
          sealed, the unlocked words are gone from your browser too.
        </p>
        <H>What we can’t do</H>
        <p>
          We can’t recover a lost link, open a letter early, change one, or take one back, because we don’t have it. If you get a letter you
          don’t want, don’t open it. Nothing happens unless you do.
        </p>
        <H>If we disappear</H>
        <p>
          Letters use the open age and tlock formats, so they can still be opened with other software, as long as drand keeps its old keys
          public. It’s designed to.
        </p>
      </div>
    </Page>
  );
}
