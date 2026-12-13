import Link from "next/link";
import { PROMPTS } from "@/lib/draft";
import { StaggerText } from "@/components/vengeance/stagger-text";
import { Cta } from "@/components/chrome";
import { ScrollWords } from "./scroll-words";

export function Why() {
  return (
    <section className="px-5 py-32 sm:px-10 sm:py-52">
      <ScrollWords
        className="mx-auto max-w-[58rem] font-fell text-[clamp(1.9rem,4.5vw,3.9rem)] leading-[1.16] tracking-[-0.01em]"
        text="A message arrives in a second and is gone by the evening. A letter takes its time. It sits there closed, with your name on it, and for a while you get to wonder. So write one to somebody. Say the thing that never fits in a chat. Then let them wait for it."
      />
    </section>
  );
}

export function Prompts() {
  return (
    <section className="overflow-x-clip px-5 py-28 sm:px-10 sm:py-40" aria-labelledby="prompts-title">
      <h2 id="prompts-title" className="text-xl text-ash sm:text-2xl">
        If you don’t know where to start, start here.
      </h2>
      <ul className="mt-8 sm:mt-12">
        {PROMPTS.map((q, i) => (
          <li key={q}>
            <Link
              href={`/write?prompt=${i + 1}`}
              className="group block py-3 font-fell text-[clamp(1.95rem,5vw,5rem)] leading-[1.04] tracking-[-0.015em] text-ivory/55 transition-colors duration-500 hover:text-ivory focus-visible:text-ivory sm:py-4"
              style={{ paddingLeft: `${[0, 7, 2, 11, 4][i]}%` }}
            >
              <span className="transition-[font-style] group-hover:italic">{q}</span>
              <span aria-hidden className="absolute ml-5 hidden -rotate-3 lg:inline-block font-hand text-[clamp(1.2rem,2vw,1.9rem)] whitespace-nowrap text-amber opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100">
                write this one
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const PROMISES = [
  ["Nobody can open it early.", "Your letter is locked to a key that hasn’t been made yet. A public network creates that key at midnight on January 1. Until then it doesn’t exist, so there’s nothing to steal, guess or ask us for."],
  ["We never see it.", "There’s no account and no database. Your letter is sealed on your own device and travels inside the link you send."],
  ["So look after the link.", "The link is the letter. If it’s lost, we can’t bring it back. They can save it to their calendar, and it’s kept in both of your browsers too."],
  ["And mean it.", "Once it’s sealed you can’t change it, and once it’s sent you can’t take it back. Anyone who has the link can read it when it opens."],
];

export function Promises() {
  return (
    <section className="px-5 py-24 sm:px-10 sm:py-36" aria-labelledby="promises-title">
      <div className="grid gap-14 lg:grid-cols-[5fr_7fr]">
        <h2 id="promises-title" className="font-fell text-[clamp(2.6rem,5vw,4.4rem)] leading-[1.02] tracking-[-0.02em] lg:sticky lg:top-24 lg:self-start">
          What keeps <em>it closed</em>
        </h2>
        <dl className="space-y-12 sm:space-y-16">
          {PROMISES.map(([t, d]) => (
            <div key={t} className="max-w-[38rem]">
              <dt className="font-fell text-[1.75rem] leading-tight italic sm:text-[2.1rem]">{t}</dt>
              <dd className="mt-3 text-[1.1rem] leading-relaxed text-ivory/75 sm:text-[1.2rem]">{d}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function Closing() {
  return (
    <section className="relative flex min-h-[92vh] flex-col items-center justify-center overflow-hidden px-5 py-28 text-center">
      <div aria-hidden className="absolute bottom-0 left-1/2 h-[110vmin] w-[170vmin] translate-y-[30%] [mask-image:linear-gradient(#000_40%,transparent_69%)] -translate-x-1/2 bg-[radial-gradient(closest-side,rgb(224_160_90/.28),transparent)]" />
      <h2 className="relative max-w-[13ch] font-fell text-[clamp(3.2rem,9.5vw,8.6rem)] leading-[0.94] tracking-[-0.025em]">
        <StaggerText inView>Say it</StaggerText> <br />
        <em>
          <StaggerText inView delay={0.25}>
            before midnight.
          </StaggerText>
        </em>
      </h2>
      <Cta href="/write" className="relative mt-14">
        Write your letter
      </Cta>
    </section>
  );
}
