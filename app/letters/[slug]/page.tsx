import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Cta, Footer, Header } from "@/components/chrome";
import { Label } from "@/components/letters/label";
import { Tools } from "@/components/letters/tools";
import { Locked } from "@/components/locked";
import { countryName } from "@/lib/letter";
import { cachedLetter } from "@/lib/server/cache";
import { home } from "@/lib/server/home";

type Props = PageProps<"/letters/[slug]">;
const find = async (slug: string) => (/^[a-z0-9]{14}$/.test(slug) ? cachedLetter(slug) : null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  // Letters stay out of search engines, so that taking one back really removes it.
  const robots = { index: false, follow: true };
  if ((await home()).phase !== "open") return { title: "Still sealed", robots };
  const letter = await find(slug);
  if (!letter) return { title: "Not here", robots };
  const title = letter.country ? `A letter from ${countryName(letter.country)}, 2026` : "A letter from 2026";
  const description = "Last year, the internet left these words behind.";
  const images = [{ url: `/api/card/letter/${slug}`, width: 1200, height: 630, alt: title }];
  return { title, description, robots, openGraph: { title, description, images, url: `/letters/${slug}` }, twitter: { card: "summary_large_image", title, description, images } };
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Letter params={params} />
    </Suspense>
  );
}

async function Letter({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const { phase } = await home();
  if (phase !== "open") return <Locked />;
  const letter = await find(slug);
  if (!letter) notFound();
  const long = Array.from(letter.message).length > 700;
  return (
    <>
      <Header />
      <div aria-hidden className="pointer-events-none absolute top-[-30vmax] left-1/2 h-[90vmax] w-[100vw] -translate-x-1/2 overflow-hidden bg-[radial-gradient(closest-side,rgb(228_170_100/.2),transparent)]" />
      <main id="main" className="relative mx-auto min-h-dvh max-w-[76rem] px-4 pt-28 pb-16 sm:px-10 sm:pt-36">
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <article className="paper px-[clamp(1.5rem,7vw,5rem)] pt-[clamp(2.4rem,6vw,4.4rem)] pb-[clamp(3rem,7vw,5rem)] shadow-[0_60px_100px_-20px_rgb(0_0_0/.9)]">
            <h1 className="sr-only">
              A letter from {letter.name ?? "someone"}
              {letter.country && ` in ${countryName(letter.country)}`}
            </h1>
            <div dir="auto" className={`font-hand whitespace-pre-line wrap-break-word ${long ? "text-[1.45rem] leading-[1.7]" : "text-[clamp(1.6rem,2.6vw,2.1rem)] leading-[1.6]"}`}>
              Dear future,
              {"\n"}
              {letter.message}
              {letter.name && <span className="mt-8 block">{letter.name}</span>}
            </div>
          </article>
          <aside className="lg:pt-4">
            <Label letter={letter} />
            <div className="mt-9">
              <Cta href={`/letters/random?not=${slug}`} prefetch={false}>
                Open another
              </Cta>
            </div>
            <div className="mt-10">
              <Tools slug={slug} />
            </div>
            <Link href="/letters" className="quiet-link mt-4 inline-block text-ash">
              All the letters
            </Link>
          </aside>
        </div>
      </main>
      <Footer />
    </>
  );
}
