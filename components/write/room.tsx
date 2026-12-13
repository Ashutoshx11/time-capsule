"use client";

import { AnimatePresence, motion } from "motion/react";
import { useStill } from "@/lib/use-still";
import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Header } from "@/components/chrome";
import { useLive } from "@/components/live/live";
import { loadDraft, loadReceipt, newDraft, saveDraft, saveReceipt, type Draft } from "@/lib/draft";
import { CATEGORIES, countryCodes, countryName, lengthOf, MAX_MESSAGE, MAX_NAME, PROMPTS, type Category, type Receipt } from "@/lib/letter";
import { screen } from "@/lib/screen";
import { setSound } from "@/lib/sound";
import { prepare, submit, SubmitError } from "@/lib/submit";
import { cn } from "@/lib/utils";
import { Ceremony } from "./ceremony";
import { Sealed } from "./sealed";
import { Turnstile } from "./turnstile";

type Step = "opening" | "write" | "sign" | "ceremony" | "sealed";
const EASE = [0.22, 1, 0.36, 1] as const;
const QUESTION = ["Imagine it’s January 1, 2027.", "What would you want to read?"];

export function Room({ prompt, ready, emailOn, turnstileKey }: { prompt: number; /** Written on the front page, so go straight to sealing. */ ready: boolean; emailOn: boolean; turnstileKey: string | null }) {
  const { stats, phase, clock, target } = useLive();
  const still = useStill();
  const [step, setStep] = useState<Step>("opening");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [human, setHuman] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [sending, setSending] = useState<Promise<Receipt> | null>(null);
  const [hint, setHint] = useState(prompt);
  const [sound, toggleSound] = useState(false);

  // Storage is only readable in the browser, so the saved draft arrives after the first paint.
  useEffect(() => {
    const done = loadReceipt();
    const saved = loadDraft();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft(saved ?? newDraft());
    if (ready && saved?.message.trim()) {
      void prepare().catch(() => {});
      setStep("sign");
      return;
    }
    if (done) {
      setReceipt(done);
      setStep("sealed");
      return;
    }
    const t = setTimeout(() => setStep((s) => (s === "opening" ? "write" : s)), saved?.message ? 900 : 2900);
    return () => clearTimeout(t);
  }, [ready]);

  useEffect(() => {
    if (draft && (step === "write" || step === "sign")) saveDraft(draft.message || draft.name ? draft : null);
  }, [draft, step]);

  const set = useCallback((part: Partial<Draft>) => setDraft((d) => d && { ...d, ...part }), []);
  const begin = () => setStep((s) => (s === "opening" ? "write" : s));

  const seal = () => {
    if (!draft) return;
    if (!consent) return setError("Please tick the box to say you’re happy for this to be public on January 1, 2027.");
    if (clock() >= target) return setError("The capsule has just opened, so it isn’t taking new letters. Yours is still saved on this device.");
    if (email && !/^\S+@\S+\.\S+$/.test(email)) return setError("That email address doesn’t look right. You can also leave it blank.");
    setError(null);
    setSending(submit(draft, email, human));
    setStep("ceremony");
    scrollTo(0, 0);
  };

  const failed = (e: unknown) => {
    const err = e instanceof SubmitError ? e : new SubmitError("", "Something went wrong. Your letter is safe on this device. Please try again.");
    if (err.code === "conflict") set({ key: crypto.randomUUID() });
    setHuman(undefined);
    setError(err.message);
    setStep("sign");
  };

  const finished = (r: Receipt) => {
    saveReceipt(r);
    saveDraft(null);
    setReceipt(r);
    setStep("sealed");
    scrollTo(0, 0);
  };

  const again = () => {
    saveReceipt(null);
    setReceipt(null);
    setConsent(false);
    setEmail("");
    setDraft(newDraft());
    setStep("write");
    scrollTo(0, 0);
  };

  if (step === "sealed" && receipt) return <Sealed receipt={receipt} onAgain={phase === "collecting" ? again : undefined} />;
  if (step === "ceremony" && draft && sending) {
    return <Ceremony draft={draft} sending={sending} total={stats?.total ?? null} onDone={finished} onFail={failed} />;
  }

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
            QUESTION.map((q, i) => (
              <motion.span
                key={q}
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
                  void prepare().catch(() => {});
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
              {ready && <Notes text={draft.message} />}
              <Signing {...{ draft, set, email, setEmail, emailOn, consent, setConsent, error }} onBack={() => setStep("write")}>
                {turnstileKey && <Turnstile siteKey={turnstileKey} onToken={setHuman} />}
              </Signing>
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
  useEffect(() => {
    if (!empty) void prepare().catch(() => {});
  }, [empty]);

  return (
    <>
      <div className="mt-6 flex min-h-12 flex-wrap items-baseline justify-center gap-x-4 gap-y-1 text-center text-[1.05rem] text-ash">
        <span aria-live="polite" className="text-ivory/75 italic">
          {hint ? PROMPTS[hint - 1] : "Anything you like. Nobody is marking this."}
        </span>
        <button type="button" className="quiet-link" onClick={nextHint}>
          {hint ? "Another question" : "Give me a question"}
        </button>
      </div>
      <div
        className="paper relative mt-6 cursor-text px-[clamp(1.4rem,7vw,4.2rem)] pt-[clamp(2.2rem,7vw,3.8rem)] pb-8 shadow-[0_50px_90px_-20px_rgb(0_0_0/.8)] [--line:2.55rem]"
        onClick={() => box.current?.focus()}
      >
        <label htmlFor={id} className="block font-hand text-[1.9rem] leading-(--line)">
          Dear future,
        </label>
        <textarea
          id={id}
          ref={box}
          value={draft.message}
          onChange={(e) => {
            const v = e.target.value;
            set({ message: lengthOf(v) > MAX_MESSAGE ? Array.from(v).slice(0, MAX_MESSAGE).join("") : v });
          }}
          aria-describedby={`${id}-left`}
          spellCheck
          dir="auto"
          placeholder={hint ? "" : "I hope…"}
          className="ruled block min-h-[calc(var(--line)*9)] w-full resize-none overflow-hidden bg-local font-hand text-[1.65rem] leading-(--line) caret-wax outline-none placeholder:text-ink/35"
        />
        <p id={`${id}-left`} className={cn("mt-5 text-right font-mono text-xs", left < 100 ? "text-wax" : "text-ink/60")}>
          {left === MAX_MESSAGE ? "up to 2,000 characters" : `${left.toLocaleString("en-US")} left`}
        </p>
      </div>
      <Notes text={draft.message} />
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

/** Quiet notes when a letter holds something worth a second thought. */
function Notes({ text }: { text: string }) {
  const flags = screen(text);
  if (flags.includes("distress")) {
    return (
      <p role="status" className="mt-6 border-l-2 border-amber pl-4 text-[1.05rem] leading-relaxed text-ivory/85">
        If this is how you feel right now, you don’t have to wait until January for someone to hear it.{" "}
        <a className="quiet-link text-champagne" href="https://findahelpline.com" target="_blank" rel="noreferrer">
          findahelpline.com
        </a>{" "}
        lists free, confidential lines in your country. You’re welcome to keep writing too.
      </p>
    );
  }
  if (flags.includes("contact") || flags.includes("link")) {
    return (
      <p role="status" className="mt-6 border-l-2 border-amber pl-4 text-[1.05rem] leading-relaxed text-ivory/85">
        This looks like it has {flags.includes("contact") ? "contact details" : "a link"} in it. Anyone will be able to read this from
        January 1, so we’d leave that out.
      </p>
    );
  }
  return null;
}

type SigningProps = {
  draft: Draft;
  set: (d: Partial<Draft>) => void;
  email: string;
  setEmail: (v: string) => void;
  emailOn: boolean;
  consent: boolean;
  setConsent: (v: boolean) => void;
  error: string | null;
  onBack: () => void;
  children?: React.ReactNode;
};

const blank =
  "border-0 border-b border-champagne/45 bg-transparent px-1 pb-0.5 text-champagne italic transition-colors placeholder:text-champagne/55 hover:border-champagne focus:border-champagne focus-visible:outline-offset-2";

function Signing({ draft, set, email, setEmail, emailOn, consent, setConsent, error, onBack, children }: SigningProps) {
  const countries = useMemo(() => countryCodes.map((c) => [c, countryName(c)] as const).sort((a, b) => a[1].localeCompare(b[1])), []);
  const alert = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (error) alert.current?.scrollIntoView({ block: "center" });
  }, [error]);
  return (
    <div className="mt-10 sm:mt-14">
      {/* A sentence to complete instead of a form to fill in. */}
      <div className="font-fell text-[clamp(1.75rem,5vw,2.7rem)] leading-[1.62]">
        This is{" "}
        <select aria-label="What kind of letter is this? Optional." className={cn(blank, "max-w-full field-sizing-content appearance-none")} value={draft.category} onChange={(e) => set({ category: e.target.value as Category | "" })}>
          <option value="">a letter</option>
          {Object.entries(CATEGORIES).map(([k, v]) => (
            <option key={k} value={k}>
              {v.toLowerCase()}
            </option>
          ))}
        </select>{" "}
        from{" "}
        <input
          aria-label="Your first name or a made-up one. Optional."
          className={cn(blank, "field-sizing-content max-w-full min-w-[3em]")}
          placeholder="someone"
          value={draft.name}
          maxLength={MAX_NAME}
          autoComplete="off"
          onChange={(e) => set({ name: e.target.value })}
        />{" "}
        <span className="whitespace-nowrap">
          in{" "}
          <select aria-label="Your country. Optional." className={cn(blank, "max-w-[74vw] field-sizing-content appearance-none text-ellipsis")} value={draft.country} onChange={(e) => set({ country: e.target.value })}>
            <option value="">the world</option>
            {countries.map(([c, n]) => (
              <option key={c} value={c}>
                {n}
              </option>
            ))}
          </select>
          .
        </span>
      </div>
      <p className="mt-5 text-[1.05rem] text-ash">All of that is optional. Leave it as it is to stay anonymous.</p>

      {emailOn && (
        <div className="mt-12">
          <label htmlFor="email" className="text-[1.15rem]">
            Want to know when it opens? <span className="text-ash">Optional.</span>
          </label>
          <input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-2 block w-full max-w-md border-b border-ivory/30 bg-transparent py-2.5 font-mono text-base placeholder:text-smoke focus:border-champagne"
          />
          <p className="mt-2.5 text-[0.98rem] text-ash">One email on opening day. It’s stored apart from your letter and never published.</p>
        </div>
      )}

      <label className="mt-12 flex cursor-pointer gap-4 text-[1.1rem] leading-relaxed">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-1.5 size-5 shrink-0 accent-amber"
        />
        <span>
          I’m 16 or older, and I agree that my letter can be published for anyone to read from January 1, 2027. I’ve left out
          personal details, mine and other people’s.{" "}
          <Link href="/privacy" target="_blank" className="quiet-link text-ash">
            How this works
          </Link>
        </span>
      </label>
      {children}

      <p ref={alert} role="alert" className={cn("mt-7 text-[1.1rem] text-[#f0a58f]", !error && "hidden")}>
        {error}
      </p>

      <div className="mt-10 flex flex-col-reverse items-center gap-8 sm:flex-row sm:justify-between">
        <button type="button" onClick={onBack} className="quiet-link text-lg text-ash">
          Back to the letter
        </button>
        <button type="submit" className="group flex items-center gap-4 font-fell text-[1.75rem] text-ivory">
          <span className="transition-colors group-hover:text-champagne">Seal it</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/art/wax-seal.webp" alt="" width={112} height={112} className="size-28 transition-transform duration-500 ease-settle group-hover:scale-108 group-hover:rotate-6 group-active:scale-95" />
        </button>
      </div>
    </div>
  );
}
