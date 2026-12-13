import Link from "next/link";
import { PROMPTS } from "@/lib/letter";
import { StaggerText } from "@/components/vengeance/stagger-text";
import { Cta } from "@/components/chrome";
import { ScrollWords } from "./scroll-words";

export function Why() {
  return (
    <section className="px-5 py-32 sm:px-10 sm:py-52">
      <ScrollWords
        className="mx-auto max-w-[58rem] font-fell text-[clamp(1.9rem,4.5vw,3.9rem)] leading-[1.16] tracking-[-0.01em]"
        text="People have always done this. We hid boxes inside cornerstones. We pressed a golden record, bolted it to a spacecraft and sent it off with a hello in fifty-five languages. We wrote our names in wet cement. Nobody asked us to. We just hoped that one day somebody would look, and know."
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
  ["Nobody has to know it was you.", "There’s no account. Leave the name and country blank if you like. Your letter will never be shown next to your capsule number, so sharing your card doesn’t give you away."],
  ["It stays shut.", "Letters are encrypted while they’re stored, and this site can’t show them to anyone before opening day. The few people who run it can read a letter to check that it’s safe to publish."],
  ["You can take it back.", "When you seal a letter you get a private key. Use it to erase your words, any time you want."],
  ["It will be public.", "That’s the point. From January 1, 2027 anyone will be able to read your letter, so leave out phone numbers, addresses and other people’s secrets."],
];

export function Promises() {
  return (
    <section className="px-5 py-24 sm:px-10 sm:py-36" aria-labelledby="promises-title">
      <div className="grid gap-14 lg:grid-cols-[5fr_7fr]">
        <h2 id="promises-title" className="font-fell text-[clamp(2.6rem,5vw,4.4rem)] leading-[1.02] tracking-[-0.02em] lg:sticky lg:top-24 lg:self-start">
          What happens <em>to your letter</em>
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

export function Closing({ mail }: { mail: boolean }) {
  return (
    <section className="relative flex min-h-[92vh] flex-col items-center justify-center overflow-hidden px-5 py-28 text-center">
      <div aria-hidden className="absolute bottom-0 left-1/2 h-[110vmin] w-[170vmin] translate-y-[30%] [mask-image:linear-gradient(#000_40%,transparent_69%)] -translate-x-1/2 bg-[radial-gradient(closest-side,rgb(224_160_90/.28),transparent)]" />
      <h2 className="relative max-w-[13ch] font-fell text-[clamp(3.2rem,9.5vw,8.6rem)] leading-[0.94] tracking-[-0.025em]">
        <StaggerText inView>Say it</StaggerText> <br />
        <em>
          <StaggerText inView delay={0.25}>
            while we’re here.
          </StaggerText>
        </em>
      </h2>
      <Cta href="/write" className="relative mt-14">
        Write your letter
      </Cta>
      {mail && (
        <Link href="/notify" className="quiet-link relative mt-8 text-lg text-ash">
          Or just tell me when it opens
        </Link>
      )}
    </section>
  );
}
