"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Header } from "@/components/chrome";
import { blank, cut, lengthOf, loadDraft, MAX_MESSAGE, MAX_NAME, PROMPTS, saveDraft, type Draft } from "@/lib/draft";
import { keep, type Kept } from "@/lib/kept";
import { inDistress } from "@/lib/screen";
import { look, seal as lock } from "@/lib/seal";
import { setSound } from "@/lib/sound";
import { opensAt, today } from "@/lib/time";
import { useYear } from "@/lib/use-clock";
import { useStill } from "@/lib/use-still";
import { cn } from "@/lib/utils";
import { Ceremony } from "./ceremony";
import { Dear } from "./dear";
import { Sent } from "./sent";

type Step = "opening" | "write" | "sign" | "ceremony" | "sent";
const EASE = [0.22, 1, 0.36, 1] as const;

export function Room() {
  const still = useStill();
  const year = useYear();
  const [step, setStep] = useState<Step>("opening");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sealing, setSealing] = useState<Promise<string> | null>(null);
  const [sent, setSent] = useState<{ letter: Kept; saved: boolean } | null>(null);
  const [hint, setHint] = useState(0);
  const [sound, toggleSound] = useState(false);

  // Storage and the address are only readable in the browser, so the saved draft arrives after the first paint.
  useEffect(() => {
    const saved = loadDraft();
    const query = new URLSearchParams(location.search);
    // Writing back to someone. Their name comes after the # so it stays on this device.
    const to = new URLSearchParams(location.hash.slice(1)).get("to");
    if (to) history.replaceState(null, "", location.pathname);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft(to && !saved.message ? { ...saved, to: cut(to, MAX_NAME) } : saved);
    const n = Number(query.get("prompt"));
    if (n >= 1 && n <= PROMPTS.length) setHint(Math.floor(n));
    // Written on the front page, so go straight to sealing.
    if (query.get("sign") && saved.message.trim()) return setStep("sign");
    const t = setTimeout(() => setStep((s) => (s === "opening" ? "write" : s)), saved.message ? 900 : 2900);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (draft && (step === "write" || step === "sign")) saveDraft(draft);
  }, [draft, step]);

  const set = useCallback((part: Partial<Draft>) => setDraft((d) => d && { ...d, ...part }), []);
  const begin = () => setStep((s) => (s === "opening" ? "write" : s));

  const seal = () => {
    if (!draft) return;
    const clean = { message: draft.message.trim(), to: draft.to.trim(), from: draft.from.trim() };
    setDraft(clean);
    setError(null);
    setSealing(
      lock({ ...clean, day: today() }, opensAt(year)).then(async (hash) => {
        await look(hash); // Read it back before anyone is told it worked.
        return hash;
      }),
    );
    setStep("ceremony");
    scrollTo(0, 0);
  };

  const finished = (hash: string) => {
    const letter: Kept = { hash, to: draft!.to, from: draft!.from, opensAt: opensAt(year), sent: true };
    setSent({ letter, saved: keep(letter) });
    saveDraft(blank);
    setStep("sent");
    scrollTo(0, 0);
  };

  const failed = () => {
    setError("We couldn’t seal it. Your letter is still saved on this device. Check your connection and try again.");
    setStep("sign");
  };

  const again = () => {
    setSent(null);
    setDraft({ ...blank, from: draft?.from ?? "" });
    setStep("write");
    scrollTo(0, 0);
  };

  if (step === "sent" && sent) return <Sent {...sent} onAgain={again} />;
  if (step === "ceremony" && draft && sealing) return <Ceremony draft={draft} sealing={sealing} onDone={finished} onFail={failed} />;

  const open = step !== "opening";
  return (
    <div className="relative min-h-dvh" onPointerDown={begin}>
      <Header>
        <button
          type="button"
          aria-pressed={sound}
          onClick={() => {
            setSound(!sound);
            toggleSound(!sound);
          }}
          className="quiet-link shrink-0 text-[0.95rem] text-ash"
        >
          Sound {sound ? "on" : "off"}
        </button>
      </Header>
      {/* The desk lamp. */}
      <motion.div
        aria-hidden
        className="pointer-events-none fixed top-[-38vmax] left-1/2 h-[92vmax] w-[110vmax] -translate-x-1/2 bg-[radial-gradient(closest-side,rgb(228_170_100/.26),rgb(217_150_80/.07)_60%,transparent)]"
        initial={{ opacity: 0 }}
        animate={{ opacity: open ? 1 : 0.45 }}
        transition={{ duration: 2.2 }}
      />
      <main id="main" className="relative mx-auto flex w-full max-w-[46rem] flex-col px-4 pt-28 pb-24 sm:px-8 sm:pt-32">
        <motion.h1
          layout={!still}
          transition={{ layout: { duration: 1.3, ease: EASE } }}
          className={cn("text-center font-fell tracking-[-0.015em]", open ? "text-[clamp(1.6rem,3.6vw,2.3rem)] leading-[1.15] text-ivory/85" : "mt-[19vh] text-[clamp(2.8rem,8.2vw,5rem)] leading-[1.04] sm:-mx-40 sm:whitespace-nowrap")}
        >
          {step === "sign" ? (
            <span className="italic">Before the wax goes on</span>
          ) : (
            [`Imagine it’s January 1, ${year}.`, "What should they be reading?"].map((q, i) => (
              <motion.span
                key={i}
                className={cn("block text-balance", i === 1 && "mt-2 italic sm:mt-0")}
                initial={still ? false : { opacity: 0, y: 18, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 1.2, delay: 0.15 + i * 0.75, ease: EASE }}
              >
                {q}
              </motion.span>
            ))
          )}
        </motion.h1>

        <AnimatePresence mode="wait" initial={false}>
          {step === "write" && draft && (
            <motion.div
              key="write"
              initial={still ? false : { opacity: 0, y: 130 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -30, transition: { duration: 0.3 } }}
              transition={{ duration: 1.2, ease: EASE }}
            >
              <Writing
                draft={draft}
                set={set}
                hint={hint}
                nextHint={() => setHint((h) => (h % PROMPTS.length) + 1)}
                onNext={() => {
                  setStep("sign");
                  scrollTo({ top: 0 });
                }}
              />
            </motion.div>
          )}
          {step === "sign" && draft && (
            <motion.form
              key="sign"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                seal();
              }}
              initial={still ? false : { opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.3 } }}
              transition={{ duration: 0.8, ease: EASE }}
            >
              <Signing {...{ draft, set, error, year }} onBack={() => setStep("write")} />
            </motion.form>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function Writing({ draft, set, hint, nextHint, onNext }: { draft: Draft; set: (d: Partial<Draft>) => void; hint: number; nextHint: () => void; onNext: () => void }) {
  const box = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const used = useMemo(() => lengthOf(draft.message), [draft.message]);
  const left = MAX_MESSAGE - used;
  const empty = !draft.message.trim();

  // Grow with the text. The page scrolls, never the letter.
  useEffect(() => {
    const el = box.current!;
    el.style.height = "0";
    el.style.height = `${el.scrollHeight}px`;
  }, [draft.message]);
  useEffect(() => {
    // Focusing on a phone would throw the keyboard up before they have looked.
    if (matchMedia("(hover: hover)").matches) box.current!.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <div className="mt-6 flex min-h-12 flex-wrap items-baseline justify-center gap-x-4 gap-y-1 text-center text-[1.05rem] text-ash">
        <span aria-live="polite" className="text-ivory/75 italic">
          {hint ? PROMPTS[hint - 1] : "Say it the way you’d say it to them."}
        </span>
        <button type="button" className="quiet-link" onClick={nextHint}>
          {hint ? "Another question" : "Give me a question"}
        </button>
      </div>
      <div
        className="paper relative mt-6 cursor-text px-[clamp(1.4rem,7vw,4.2rem)] pt-[clamp(2.2rem,7vw,3.8rem)] pb-8 shadow-[0_50px_90px_-20px_rgb(0_0_0/.8)] [--line:2.55rem]"
        onClick={(e) => e.target instanceof HTMLInputElement || box.current?.focus()}
      >
        <Dear to={draft.to} onChange={(to) => set({ to })} className="font-hand text-[1.9rem] leading-(--line)" />
        <textarea
          aria-label="Your letter"
          ref={box}
          value={draft.message}
          onChange={(e) => set({ message: cut(e.target.value, MAX_MESSAGE) })}
          aria-describedby={`${id}-left`}
          spellCheck
          dir="auto"
          placeholder={hint ? "" : "I hope…"}
          className="ruled block min-h-[calc(var(--line)*9)] w-full resize-none overflow-hidden bg-local font-hand text-[1.65rem] leading-(--line) caret-wax outline-none placeholder:text-ink/35"
        />
        <p id={`${id}-left`} className={cn("mt-5 text-right font-mono text-xs", left < 100 ? "text-wax" : "text-ink/60")}>
          {left === MAX_MESSAGE ? "up to 1,500 characters" : `${left.toLocaleString("en-US")} left`}
        </p>
      </div>
      <Care text={draft.message} />
      <div className="mt-9 flex flex-wrap items-center justify-between gap-4">
        <p className="text-[0.98rem] text-ash">{empty ? "Saved only on this device until you seal it." : "Draft saved on this device."}</p>
        <button
          type="button"
          disabled={empty}
          onClick={onNext}
          className="inline-flex min-h-13 items-center bg-ivory px-7 font-fell text-[1.3rem] text-night transition duration-300 hover:bg-champagne disabled:opacity-35"
        >
          I’m done writing
        </button>
      </div>
    </>
  );
}

/** A quiet note, so nobody leaves something urgent in an envelope. */
function Care({ text }: { text: string }) {
  if (!inDistress(text)) return null;
  return (
    <p role="status" className="mt-6 border-l-2 border-amber pl-4 text-[1.05rem] leading-relaxed text-ivory/85">
      If this is how you feel right now, please don’t leave it for January. They can’t read this until then.{" "}
      <a className="quiet-link text-champagne" href="https://findahelpline.com" target="_blank" rel="noreferrer">
        findahelpline.com
      </a>{" "}
      lists free, confidential lines in your country. You’re welcome to keep writing too.
    </p>
  );
}

const gap =
  "field-sizing-content max-w-full min-w-[3em] border-0 border-b border-champagne/45 bg-transparent px-1 pb-0.5 text-champagne italic transition-colors placeholder:text-champagne/55 hover:border-champagne focus:border-champagne focus-visible:outline-offset-2";

function Signing({ draft, set, error, year, onBack }: { draft: Draft; set: (d: Partial<Draft>) => void; error: string | null; year: number; onBack: () => void }) {
  const name = (key: "to" | "from", label: string, placeholder: string) => (
    <input
      aria-label={label}
      className={gap}
      placeholder={placeholder}
      size={Math.max(7, draft[key].length)}
      value={draft[key]}
      autoComplete="off"
      onChange={(e) => set({ [key]: cut(e.target.value, MAX_NAME) })}
    />
  );
  return (
    <div className="mt-10 sm:mt-14">
      {/* A sentence to complete instead of a form to fill in. */}
      <div className="font-fell text-[clamp(1.75rem,5vw,2.7rem)] leading-[1.62]">
        This is a letter to {name("to", "Who is it for?", "someone")} <span className="whitespace-nowrap">from {name("from", "Your name", "me")}</span>
      </div>
      <p className="mt-7 max-w-[34rem] text-[1.1rem] leading-relaxed text-ivory/75">
        They’ll see both names on the envelope straight away. Everything else stays shut until midnight on January 1, {year}. After this you can’t change a word, or read
        it again before then.
      </p>
      <Care text={draft.message} />
      <p role="alert" className={cn("mt-7 text-[1.1rem] text-[#f0a58f]", !error && "hidden")}>
        {error}
      </p>
      <div className="mt-12 flex flex-col-reverse items-center gap-8 sm:flex-row sm:justify-between">
        <button type="button" onClick={onBack} className="quiet-link text-lg text-ash">
          Back to the letter
        </button>
        <button type="submit" disabled={!draft.message.trim()} className="group flex items-center gap-4 font-fell text-[1.75rem] text-ivory">
          <span className="transition-colors group-hover:text-champagne">Seal it</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/art/wax-seal.webp" alt="" width={112} height={112} className="size-28 transition-transform duration-500 ease-settle group-hover:scale-108 group-hover:rotate-6 group-active:scale-95" />
        </button>
      </div>
    </div>
  );
}
