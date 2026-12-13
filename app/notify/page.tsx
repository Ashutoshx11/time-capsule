import type { Metadata } from "next";
import { Suspense } from "react";
import { Cta } from "@/components/chrome";
import { NotifyForm } from "@/components/forms/notify-form";
import { TokenAction } from "@/components/forms/token-action";
import { Page } from "@/components/page";
import { home } from "@/lib/server/home";
import { env } from "@/lib/server/env";

// The address holds a token, so it must not travel to other sites or into a search index.
export const metadata: Metadata = { title: "Opening day email", robots: { index: false }, referrer: "no-referrer" };

export default function NotifyPage({ searchParams }: PageProps<"/notify">) {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Notify searchParams={searchParams} />
    </Suspense>
  );
}

async function Notify({ searchParams }: Pick<PageProps<"/notify">, "searchParams">) {
  const { t, leave } = await searchParams;
  if (typeof leave === "string") {
    return (
      <Page title="Stop the opening email" lead="We’ll delete your address. Any letter you left stays exactly where it is.">
        <TokenAction kind="leave" token={leave} />
      </Page>
    );
  }
  if (typeof t === "string") {
    return (
      <Page
        title={
          <>
            One letter <em>back to you</em>
          </>
        }
        lead="Confirm that you want one email on January 1, 2027, the day the capsule opens."
      >
        <TokenAction kind="confirm" token={t} />
      </Page>
    );
  }
  if ((await home()).phase === "open") {
    return (
      <Page
        title={
          <>
            It’s <em>open.</em>
          </>
        }
        lead="No need to wait for an email. The letters are here."
      >
        <Cta href="/" className="mt-10">
          Read the letters
        </Cta>
      </Page>
    );
  }
  return (
    <Page
      title={
        <>
          Know <em>when it opens</em>
        </>
      }
      lead="We’ll write to you once, on January 1, 2027."
    >
      <div className="mt-12">{env.mail ? <NotifyForm /> : <p className="text-lg text-ash">Email reminders aren’t available right now.</p>}</div>
    </Page>
  );
}
