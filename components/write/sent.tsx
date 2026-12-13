"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button, Header } from "@/components/chrome";
import { calendarFile, saveFile } from "@/lib/calendar";
import type { Kept } from "@/lib/kept";
import { linkFor } from "@/lib/site";
import { longDate, when } from "@/lib/time";
import { useStill } from "@/lib/use-still";

const never = () => () => {};

export function Sent({ letter, saved, onAgain }: { letter: Kept; /** Whether this browser could keep a copy of the link. */ saved: boolean; onAgain: () => void }) {
  const still = useStill();
  const heading = useRef<HTMLHeadingElement>(null);
  const [said, setSaid] = useState("");
  const canShare = useSyncExternalStore(never, () => typeof navigator.share === "function", () => false);
  const url = linkFor(letter.hash);
  const text = `I wrote you a letter. It’s sealed until ${longDate(letter.opensAt)}, and nobody can open it before then, not even me. Keep this link:`;
  const who = letter.to || "them";

  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  const copy = () =>
    navigator.clipboard.writeText(url).then(
      () => setSaid("Copied. Paste it wherever you two talk."),
      () => setSaid("Couldn’t copy. Select the link below and copy it yourself."),
    );
  const share = () =>
    navigator.share({ text, url }).catch((e) => {
      if (!(e instanceof DOMException && e.name === "AbortError")) setSaid("Sharing didn’t work here. Copy the link instead.");
    });
  const rise = (delay: number) => (still ? {} : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 1, delay, ease: [0.22, 1, 0.36, 1] as const } });

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <Header />
      <div aria-hidden className="absolute top-1/2 right-[-20vmax] h-[90vmax] w-[90vmax] -translate-y-1/2 bg-[radial-gradient(closest-side,rgb(224_160_90/.28),rgb(217_140_70/.07)_55%,transparent)]" />
      <main id="main" className="relative mx-auto grid min-h-dvh max-w-[84rem] grid-cols-[minmax(0,1fr)] items-center gap-x-16 gap-y-12 px-5 pt-28 pb-20 sm:px-10 lg:grid-cols-[7fr_5fr]">
        <motion.div
          aria-hidden
          {...(still ? {} : { initial: { opacity: 0, y: 40, rotate: 0 }, animate: { opacity: 1, y: 0, rotate: 3 }, transition: { duration: 1.4, ease: [0.22, 1, 0.36, 1] as const } })}
          className="mx-auto w-[min(78vw,24rem)] lg:order-last lg:w-full"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/art/envelope-sealed.webp" alt="" width={1200} height={800} className="h-auto w-full drop-shadow-[0_40px_50px_rgb(0_0_0/.65)]" />
        </motion.div>
        <div>
          <motion.h1 {...rise(0)} ref={heading} tabIndex={-1} className="font-fell text-[clamp(2.9rem,6.4vw,5.6rem)] leading-[0.98] tracking-[-0.02em] outline-none">
            It’s sealed. <em>Now send it to {who}.</em>
          </motion.h1>
          <motion.p {...rise(0.15)} className="mt-6 max-w-[34rem] text-[1.15rem] leading-relaxed text-ivory/80 sm:text-xl">
            Your letter is inside this link. It opens {when(letter.opensAt)}.
          </motion.p>
          <motion.div {...rise(0.3)} className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-5">
            {canShare ? <Button onClick={share}>Send the letter</Button> : <Button onClick={copy}>Copy the link</Button>}
            <a className="quiet-link text-lg" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`}>
              WhatsApp
            </a>
            <a className="quiet-link text-lg" href={`mailto:?subject=${encodeURIComponent("A letter for you")}&body=${encodeURIComponent(`${text}\n\n${url}`)}`}>
              Email
            </a>
            {canShare && (
              <button type="button" className="quiet-link text-lg" onClick={copy}>
                Copy the link
              </button>
            )}
          </motion.div>
          <p role="status" className="mt-3 min-h-6 text-ash">
            {said}
          </p>

          <motion.section {...rise(0.45)} className="mt-7 max-w-[36rem] border-t border-ivory/12 pt-7" aria-labelledby="keep-title">
            <h2 id="keep-title" className="font-fell text-[1.6rem]">
              Keep the link
            </h2>
            <p className="mt-2 text-[1.08rem] leading-relaxed text-ivory/75">
              The link is the only copy, and we can’t recover it. {saved ? "It’s saved under “Your letters” in this browser." : "This browser wouldn’t save it, so copy it somewhere safe."} If
              you wrote to yourself, put it in your calendar.
            </p>
            <p className="mt-4 max-h-20 overflow-y-auto font-mono text-xs leading-relaxed break-all text-ash select-all" tabIndex={0} aria-label="The link">
              {url}
            </p>
            <div className="mt-5 flex flex-wrap gap-x-7 gap-y-3">
              <button type="button" className="quiet-link" onClick={() => saveFile("letter.ics", "text/calendar", calendarFile({ title: `The letter to ${letter.to || "you"} opens`, url, at: letter.opensAt }))}>
                Add to calendar
              </button>
              <button type="button" className="quiet-link" onClick={onAgain}>
                Write another letter
              </button>
            </div>
          </motion.section>
        </div>
      </main>
    </div>
  );
}
