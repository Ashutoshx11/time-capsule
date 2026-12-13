import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Cta, Footer, Header } from "@/components/chrome";
import { Countdown } from "@/components/live/countdown";
import { LiveProvider } from "@/components/live/live";
import { HeroEnvelope } from "@/components/home/hero-envelope";
import { home } from "@/lib/server/home";
import { shared } from "@/lib/server/letters";
import { capsuleNo, monthOf } from "@/lib/time";

type Props = PageProps<"/s/[share]">;

async function find(share: string) {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  return /^[a-z0-9]{14}$/.test(share) ? shared(share) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { share } = await params;
  const card = await find(share);
  if (!card) return { title: "Not here", robots: { index: false } };
  const title = `Capsule ${capsuleNo(card.number)} is a message for the future`;
  const description = `Sealed in ${monthOf(card.sealedOn)}. Opening January 1, 2027.`;
  const images = [{ url: `/api/card/${share}?shape=wide`, width: 1200, height: 630, alt: `A sealed envelope. ${title}.` }];
  return {
    title: { absolute: title },
    description,
    // Thousands of near-identical pages are no use in a search index.
    robots: { index: false },
    openGraph: { title, description, images, url: `/s/${share}`, type: "website" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Shared params={params} />
    </Suspense>
  );
}

async function Shared({ params }: Pick<Props, "params">) {
  const card = await find((await params).share);
  if (!card) notFound();
  const { phase, stats } = await home();
  return (
    <LiveProvider initial={stats} phase={phase}>
      <Header />
      <div className="overflow-hidden">
      <main id="main" className="relative mx-auto grid min-h-dvh max-w-[84rem] grid-cols-[minmax(0,1fr)] items-center gap-x-10 gap-y-16 px-5 pt-28 pb-16 sm:px-10 lg:grid-cols-[6fr_5fr]">
        <div className="relative z-10">
          <p className="font-mono text-xl text-champagne">Capsule {capsuleNo(card.number)}</p>
          <h1 className="mt-5 font-fell text-[clamp(2.9rem,6.6vw,6rem)] leading-[0.96] tracking-[-0.02em]">
            Somebody left a message <em>for the future.</em>
          </h1>
          <p className="mt-7 max-w-[30rem] text-[1.2rem] leading-relaxed text-ivory/80">
            {phase === "open"
              ? "It was sealed in " + monthOf(card.sealedOn) + ". The capsule is open now, and the letters are out. We can’t say which one is theirs."
              : `It was sealed in ${monthOf(card.sealedOn)}, and nobody visiting this site can read it until January 1, 2027. You can still put yours beside it.`}
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-5">
            <Cta href={phase === "collecting" ? "/write" : "/"}>{phase === "collecting" ? "Write your letter" : "Read the letters"}</Cta>
            {phase === "collecting" && (
              <Link href="/" className="quiet-link text-lg">
                What is this?
              </Link>
            )}
          </div>
          {phase !== "open" && <Countdown className="mt-14" label="Until the capsule opens" />}
        </div>
        <HeroEnvelope src="/art/envelope-sealed.webp" alt="An envelope closed with red wax." className="relative mx-auto w-[min(80vw,34rem)]" />
      </main>
      </div>
      <Footer />
    </LiveProvider>
  );
}
