import Link from "next/link";
import { Cta, Footer, Header } from "@/components/chrome";
import { StaggerText } from "@/components/vengeance/stagger-text";
import { CATEGORIES } from "@/lib/letter";
import { cachedShelves } from "@/lib/server/cache";
import { Unsealing } from "./unsealing";
import { World } from "./world";

const PLURAL: Record<string, string> = {
  dream: "Dreams",
  regret: "Regrets",
  prediction: "Predictions",
  ambition: "Ambitions",
  memory: "Memories",
  promise: "Promises",
  humanity: "Things to remember",
} satisfies Record<keyof typeof CATEGORIES, string>;

/** The capsule is open. */
export async function Opened() {
  const { categories } = await cachedShelves().catch(() => ({ categories: [] }));
  const most = Math.max(1, ...categories.map((c) => c.n));
  return (
    <>
      <Header />
      <main id="main">
        <section className="relative overflow-hidden px-5 pt-28 pb-24 sm:px-10 sm:pt-32">
          <div aria-hidden className="absolute inset-0 overflow-hidden [mask-image:linear-gradient(#000_72%,transparent)]">
            <div className="absolute top-[18rem] left-1/2 h-[120vmax] w-[130vmax] -translate-x-1/2 bg-[radial-gradient(closest-side,rgb(228_166_94/.3),rgb(217_140_70/.07)_55%,transparent)]" />
          </div>
          <h1 className="relative mx-auto max-w-[17ch] text-center font-fell text-[clamp(2.9rem,min(6.6vw,11.5dvh),6.6rem)] leading-[0.96] tracking-[-0.025em]">
            <StaggerText delay={0.1}>Last year,</StaggerText> <StaggerText delay={0.5}>the internet left</StaggerText>{" "}
            <em>
              <StaggerText delay={0.9}>these words behind.</StaggerText>
            </em>
          </h1>
          <div className="relative mt-12 sm:mt-14">
            <Unsealing />
          </div>
        </section>

        {categories.length > 0 && (
          <section className="px-5 py-28 sm:px-10 sm:py-40" aria-labelledby="shelves">
            <h2 id="shelves" className="text-xl text-ash sm:text-2xl">
              What they left
            </h2>
            <ul className="mt-8">
              {categories.map((c) => (
                <li key={c.key}>
                  <Link href={`/letters?category=${c.key}`} className="group flex items-baseline gap-5 py-1.5 font-fell leading-[1.04] tracking-[-0.015em] text-ivory/80 transition-colors duration-500 hover:text-ivory">
                    {/* The bigger the word, the more letters of that kind. */}
                    <span className="group-hover:italic" style={{ fontSize: `clamp(1.9rem, ${3 + 5 * Math.sqrt(c.n / most)}vw, ${3 + 5 * Math.sqrt(c.n / most)}rem)` }}>
                      {PLURAL[c.key]}
                    </span>
                    <span className="font-mono text-base text-amber">{c.n.toLocaleString("en-US")}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Cta href="/letters" className="mt-14">
              Read them in order
            </Cta>
          </section>
        )}
        <World />
      </main>
      <Footer />
    </>
  );
}
