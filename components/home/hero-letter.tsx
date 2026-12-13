"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Cta } from "@/components/chrome";
import { Envelope } from "@/components/envelope";
import { loadDraft, newDraft, saveDraft, type Draft } from "@/lib/draft";
import { lengthOf, MAX_MESSAGE } from "@/lib/letter";
import { SETTLE } from "@/lib/sequence";
import { useStill } from "@/lib/use-still";
import { cn } from "@/lib/utils";

/** First words only, for people who don't know how to begin. Never shown as somebody's letter. */
const STARTS = ["I never told anyone that…", "By the time you read this…", "Please don’t forget…", "I hope…"];

/**
 * The front page is the letter. It comes out of its envelope and you can write
 * on it straight away. What you write is the same draft /write uses.
 */
export function HeroLetter({ className }: { className?: string }) {
  const still = useStill();
  const flap = useMotionValue(1);
  const out = useMotionValue(0);
  const y = useTransform(out, [0, 1], ["62%", "0%"]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [focused, setFocused] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const message = draft?.message ?? "";
  const written = message.trim() !== "";

  useEffect(() => {
    const saved = loadDraft() ?? newDraft();
    // Keep anything typed before the page came alive.
    const early = box.current?.value;
    setDraft(early ? { ...saved, message: early } : saved);
  }, []);

  useEffect(() => {
    if (still) return out.set(1);
    const a = animate(out, 1, { duration: 1.7, delay: 0.75, ease: [...SETTLE] });
    return () => a.stop();
  }, [still, out]);

  const write = (v: string) => {
    const d = { ...(draft ?? newDraft()), message: lengthOf(v) > MAX_MESSAGE ? Array.from(v).slice(0, MAX_MESSAGE).join("") : v };
    setDraft(d);
    saveDraft(d.message || d.name ? d : null);
  };

  return (
    <div className={cn("relative", className)}>
      <div
        aria-hidden
        className={cn(
          "absolute -inset-x-[75%] -top-[130%] -bottom-[70%] bg-[radial-gradient(closest-side,rgb(236_164_86/.62),rgb(222_140_66/.3)_38%,rgb(200_120_60/.08)_70%,transparent)] transition-opacity duration-1000",
          focused ? "opacity-100" : "opacity-80",
        )}
      />
      <motion.div initial={still ? false : { y: "45%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 1.5, delay: 0.1, ease: SETTLE }}>
        <Envelope flap={flap} className="drop-shadow-[0_30px_50px_rgb(0_0_0/.55)]">
          {/* Cut off at the bottom of the envelope only, so the sheet never shows below it. */}
          <div className="absolute inset-x-[5.5%] bottom-[5%] h-[165%] [clip-path:inset(-3rem_-3rem_0_-3rem)]">
            <motion.div style={{ y }} className="paper h-full cursor-text px-[8%] pt-[6.5%] font-hand shadow-[0_-10px_40px_rgb(0_0_0/.35)] [--line:2.35rem] lg:[--line:clamp(1.9rem,4.6svh,2.6rem)]" onClick={() => box.current?.focus()}>
              <label htmlFor="hero-letter" className="block text-[calc(var(--line)*0.78)] leading-(--line)">
                Dear future,
              </label>
              <div className="relative">
                <textarea
                  id="hero-letter"
                  ref={box}
                  value={message}
                  onChange={(e) => write(e.target.value)}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  rows={4}
                  dir="auto"
                  spellCheck
                  autoComplete="off"
                  className="ruled relative block h-[calc(var(--line)*4)] w-full resize-none overflow-y-auto bg-local text-[calc(var(--line)*0.68)] leading-(--line) caret-wax outline-none [scrollbar-width:thin]"
                />
                {!written && <Start quiet={focused} still={still} />}
              </div>
            </motion.div>
          </div>
        </Envelope>
        <div className="absolute inset-x-0 top-[78%] z-20 flex -translate-y-1/2 justify-center">
          <Cta href={written ? "/write?sign=1" : "/write"} className="bg-night px-8 text-ivory shadow-[0_12px_30px_-8px_rgb(60_30_5/.7)] hover:bg-wax">
            {written ? "Seal it until 2027" : "Write your letter"}
          </Cta>
        </div>
      </motion.div>
    </div>
  );
}

/** A pen trying a few first lines. It stops on the last one. */
function Start({ quiet, still }: { quiet: boolean; still: boolean }) {
  const [text, setText] = useState("");
  useEffect(() => {
    if (still || quiet) return;
    let stop = false;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    (async () => {
      await wait(2100);
      for (const [i, line] of STARTS.entries()) {
        for (let n = 1; n <= line.length && !stop; n++) {
          setText(line.slice(0, n));
          await wait(55 + (n % 4) * 14);
        }
        if (i === STARTS.length - 1) return;
        await wait(1700);
        for (let n = line.length; n >= 0 && !stop; n -= 2) {
          setText(line.slice(0, n));
          await wait(18);
        }
        if (stop) return;
        await wait(260);
      }
    })();
    return () => {
      stop = true;
    };
  }, [still, quiet]);
  return (
    <p aria-hidden className={cn("pointer-events-none absolute inset-x-0 top-0 text-[calc(var(--line)*0.68)] leading-(--line) transition-opacity duration-300", quiet ? "opacity-0" : "opacity-70")}>
      {still ? STARTS.at(-1) : text}
      <span className="ml-0.5 inline-block h-[0.95em] w-[1.5px] translate-y-[0.18em] animate-caret bg-wax" />
    </p>
  );
}
