"use client";

import { motion } from "motion/react";
import { useStill } from "@/lib/use-still";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button, Header } from "@/components/chrome";
import type { Receipt } from "@/lib/letter";
import { SITE_URL } from "@/lib/site";
import { capsuleNo } from "@/lib/time";

const TEXT = "I just left a message for 2027. Nobody can read it until January 1.";
const never = () => () => {};

export function Sealed({ receipt, onAgain }: { receipt: Receipt; onAgain?: () => void }) {
  const still = useStill();
  const heading = useRef<HTMLHeadingElement>(null);
  const [said, setSaid] = useState("");
  const [busy, setBusy] = useState(false);
  const canShare = useSyncExternalStore(never, () => typeof navigator.share === "function", () => false);
  const url = `${SITE_URL}/s/${receipt.shareId}`;
  const card = `/api/card/${receipt.shareId}`;
  const fileName = `time-capsule-${String(receipt.number).padStart(6, "0")}.png`;

  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  const share = async () => {
    setBusy(true);
    try {
      const blob = await (await fetch(`${card}?shape=story`)).blob();
      const files = [new File([blob], fileName, { type: "image/png" })];
      await navigator.share(navigator.canShare?.({ files }) ? { files, text: `${TEXT} ${url}` } : { text: TEXT, url });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) setSaid("Sharing didn’t work here. You can save the picture instead.");
    } finally {
      setBusy(false);
    }
  };

  const rise = (delay: number) => (still ? {} : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 1, delay, ease: [0.22, 1, 0.36, 1] as const } });

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <Header />
      <div aria-hidden className="absolute top-0 left-1/2 h-[90vmax] w-[90vmax] -translate-x-1/2 -translate-y-1/3 bg-[radial-gradient(closest-side,rgb(224_160_90/.2),transparent)] lg:left-3/4" />
      <main id="main" className="relative mx-auto grid max-w-[78rem] items-center gap-x-16 gap-y-10 px-5 pt-28 pb-24 sm:px-10 lg:min-h-dvh lg:grid-cols-[1fr_minmax(0,27rem)] lg:content-center lg:pt-24">
        <div>
          <motion.h1 {...rise(0)} ref={heading} tabIndex={-1} className="font-fell text-[clamp(2.9rem,6.4vw,5.6rem)] leading-[0.98] tracking-[-0.02em] outline-none">
            Your words are now <em>part of history.</em>
          </motion.h1>
          <motion.p {...rise(0.2)} className="mt-6 font-fell text-[1.6rem] text-champagne italic sm:text-[1.9rem]">
            See you on January 1, 2027.
          </motion.p>
          {receipt.email === "check-inbox" && <p className="mt-5 text-[1.1rem] text-ivory/80">We’ve sent you an email. Open it and confirm, and we’ll write to you on opening day.</p>}
          {receipt.email === "failed" && <p className="mt-5 text-[1.1rem] text-ivory/80">Your letter is sealed, but we couldn’t set up the email reminder. You can sign up for it later on the front page.</p>}

        </div>
        <motion.figure {...(still ? {} : { initial: { opacity: 0, y: 60, rotate: -3 }, animate: { opacity: 1, y: 0, rotate: 1.6 }, transition: { duration: 1.5, delay: 0.25, ease: [0.22, 1, 0.36, 1] as const } })} className="mx-auto w-[78%] max-w-[24rem] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:w-full lg:max-w-none">
          {/* eslint-disable-next-line @next/next/no-img-element -- made on the server, already the right size */}
          <img
            src={`${card}?shape=portrait`}
            width={1080}
            height={1350}
            alt={`Your share card: a sealed envelope. I left a message for the future. Capsule ${capsuleNo(receipt.number)}, opening January 1, 2027.`}
            className="h-auto w-full bg-dusk shadow-[0_50px_90px_-20px_rgb(0_0_0/.9)]"
          />
        </motion.figure>
        <div className="lg:col-start-1">
          <motion.div {...rise(0.4)} className="flex flex-wrap items-center gap-x-7 gap-y-5">
            {canShare && (
              <Button onClick={share} disabled={busy}>
                {busy ? "Getting your card…" : "Share your card"}
              </Button>
            )}
            <a href={`${card}?shape=portrait&download`} download={fileName} className={canShare ? "quiet-link text-lg" : "inline-flex min-h-13 items-center bg-ivory px-7 font-fell text-[1.3rem] text-night transition-colors hover:bg-champagne"}>
              Save the picture
            </a>
            <a className="quiet-link text-lg" target="_blank" rel="noreferrer" href={`https://x.com/intent/post?text=${encodeURIComponent(TEXT)}&url=${encodeURIComponent(url)}`}>
              Post on X
            </a>
            <a className="quiet-link text-lg" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${TEXT} ${url}`)}`}>
              Send on WhatsApp
            </a>
          </motion.div>
          <p role="status" className="mt-3 min-h-6 text-ash">{said}</p>

          <motion.section {...rise(0.6)} className="mt-9 max-w-[36rem] border-t border-ivory/12 pt-7" aria-labelledby="key-title">
            <h2 id="key-title" className="font-fell text-[1.6rem]">
              Keep this key
            </h2>
            <p className="mt-2 text-[1.08rem] leading-relaxed text-ivory/75">
              It’s the only way to take your letter back, or to find it when the capsule opens. We can’t recover it for you. Don’t share it: your
              card doesn’t show it.
            </p>
            <p className="mt-4 font-mono text-[clamp(0.95rem,2.5vw,1.15rem)] leading-relaxed break-words text-champagne select-all">{receipt.withdrawToken}</p>
            <div className="mt-4 flex flex-wrap gap-x-7 gap-y-3">
              <button
                type="button"
                className="quiet-link"
                onClick={() =>
                  navigator.clipboard.writeText(receipt.withdrawToken).then(
                    () => setSaid("Key copied."),
                    () => setSaid("Couldn’t copy. Select the key and copy it yourself."),
                  )
                }
              >
                Copy the key
              </button>
              <a className="quiet-link" download={`time-capsule-key-${receipt.number}.txt`} href={keyFile(receipt)}>
                Save it as a file
              </a>
            </div>
          </motion.section>

          <p className="mt-12 flex flex-wrap gap-x-7 gap-y-3 text-ash">
            {onAgain && (
              <button type="button" className="quiet-link" onClick={onAgain}>
                Write another letter
              </button>
            )}
            <Link className="quiet-link" href="/#capsule">
              See the capsule
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

const keyFile = (r: Receipt) =>
  `data:text/plain;charset=utf-8,${encodeURIComponent(
    `The Internet's Time Capsule
Capsule ${capsuleNo(r.number)}, sealed ${r.sealedOn}

Private key: ${r.withdrawToken}

Use it at ${SITE_URL}/my-letter to take your letter back at any time,
or to find it after January 1, 2027. Anyone with this key can do the same.
`,
  )}`;
