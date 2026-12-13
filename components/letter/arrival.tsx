"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Cta, Header } from "@/components/chrome";
import { Countdown } from "@/components/countdown";
import { HeroEnvelope } from "@/components/home/hero-envelope";
import { calendarFile, saveFile } from "@/lib/calendar";
import { keep, markOpened, useKept } from "@/lib/kept";
import { CantOpen, look, unseal, type Envelope, type Letter } from "@/lib/seal";
import { linkFor } from "@/lib/site";
import { when } from "@/lib/time";
import { useRemaining } from "@/lib/use-clock";
import { Reveal } from "./reveal";

const TROUBLE = {
  early: "The key for this letter isn’t out yet. If your clock is right, try again in a few seconds.",
  offline: "We couldn’t fetch the key. Check your connection and try again. Your letter is fine.",
  broken: "This letter won’t open. Ask whoever sent it for the link again.",
};

const capital = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);

/** Where a link leads: a closed envelope with your name on it, until it's time. */
export function Arrival() {
  const [found, setFound] = useState<{ hash: string; envelope: Envelope | null } | null>(null);

  useEffect(() => {
    let last = "";
    const read = async () => {
      const hash = location.hash.slice(1);
      last = hash;
      const envelope = hash ? await look(hash).catch(() => null) : null;
      if (hash !== last) return;
      if (envelope) keep({ hash, to: envelope.to, from: envelope.from, opensAt: envelope.opensAt, sent: false });
      setFound({ hash, envelope });
    };
    void read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);

  if (!found) return <div className="min-h-dvh" />;
  if (!found.envelope) return <Torn />;
  return <Closed key={found.hash} hash={found.hash} envelope={found.envelope} />;
}

function Closed({ hash, envelope }: { hash: string; envelope: Envelope }) {
  const { to, from, opensAt } = envelope;
  const left = useRemaining(opensAt);
  const mine = useKept()?.find((k) => k.hash === hash)?.sent ?? false;
  const [letter, setLetter] = useState<Letter | null>(null);
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState<string | null>(null);
  const ready = left === 0;
  const who = capital(from) || "Somebody";

  // The key is the same every time, so getting it ready makes the seal break at once.
  const opening = useRef<Promise<Letter> | null>(null);
  const prepare = useCallback(() => {
    if (!opening.current) {
      opening.current = unseal(envelope);
      opening.current.catch(() => (opening.current = null));
    }
    return opening.current;
  }, [envelope]);
  useEffect(() => {
    // A moment's pause, spread out, because the key appears a beat after midnight for everyone at once.
    if (!ready) return;
    const t = setTimeout(() => void prepare().catch(() => {}), 1500 + Math.random() * 2500);
    return () => clearTimeout(t);
  }, [ready, prepare]);

  const open = async () => {
    setBusy(true);
    setTrouble(null);
    try {
      setLetter(await prepare());
      markOpened(hash);
    } catch (e) {
      setTrouble(TROUBLE[e instanceof CantOpen ? e.why : "broken"]);
    } finally {
      setBusy(false);
    }
  };

  const back = from && !mine ? `/write#to=${encodeURIComponent(from)}` : "/write";
  return (
    <>
      <Header />
      <div className="overflow-hidden">
        <main id="main" className="relative mx-auto grid min-h-dvh max-w-[84rem] grid-cols-[minmax(0,1fr)] content-center items-center gap-x-10 gap-y-12 px-5 pt-28 pb-16 sm:px-10 lg:grid-cols-[6fr_5fr]">
          <div className="relative z-10">
            <h1 className="font-fell text-[clamp(2.9rem,6.6vw,6rem)] leading-[0.96] tracking-[-0.02em] wrap-break-word">
              {mine ? (
                <>
                  Your letter to {to || "someone"} <em>{ready ? "is open." : "is sealed."}</em>
                </>
              ) : (
                <>
                  {to && `${capital(to)}, `}
                  <em>{to ? "you have a letter." : "You have a letter."}</em>
                </>
              )}
            </h1>
            <p className="mt-6 max-w-[30rem] text-[1.2rem] leading-relaxed text-ivory/80">
              {ready
                ? mine
                  ? `It opened ${when(opensAt)}.`
                  : `${who} wrote it for this day. It’s ready.`
                : mine
                  ? `It opens ${when(opensAt)}. Nobody can read it before then.`
                  : `${who} sealed it until ${when(opensAt).replace(/^at |^on /, "")}. Nobody can open it before then, not even ${from || "them"}.`}
            </p>
            {ready ? (
              <Button onClick={open} disabled={busy} className="mt-9">
                {busy ? "Breaking the seal…" : "Break the seal"}
              </Button>
            ) : (
              <>
                <Countdown to={opensAt} label="Opens in" className="mt-10" digits="text-[clamp(2.4rem,11vw,4rem)]" />
                <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-5">
                  <Button onClick={() => saveFile("letter.ics", "text/calendar", calendarFile({ title: mine ? `The letter to ${to || "someone"} opens` : `A letter from ${from || "somebody"} opens`, url: linkFor(hash), at: opensAt }))}>
                    Add to calendar
                  </Button>
                  <Link href={back} className="quiet-link text-lg">
                    {mine ? "Write another" : from ? `Write one to ${from}` : "Write one to somebody"}
                  </Link>
                </div>
                <p className="mt-6 max-w-[28rem] text-ash">Keep the link. The letter is inside it, and there’s no other copy.</p>
              </>
            )}
            <p role="alert" className="mt-6 max-w-[30rem] text-lg text-[#f0a58f] empty:hidden">
              {trouble}
            </p>
          </div>
          <HeroEnvelope src="/art/envelope-sealed.webp" alt="An envelope closed with red wax." className="relative mx-auto w-[min(80vw,34rem)] max-lg:order-first max-lg:w-[min(66vw,24rem)]" />
        </main>
      </div>
      {letter && (
        <Reveal letter={letter} onClose={() => setLetter(null)}>
          <div className="mt-7">
            <Cta href={back}>{mine || !from ? "Write a letter" : `Write back to ${from}`}</Cta>
          </div>
        </Reveal>
      )}
    </>
  );
}

function Torn() {
  return (
    <>
      <Header />
      <main id="main" className="grid min-h-dvh place-items-center px-5 py-28 text-center">
        <div>
          <h1 className="mx-auto max-w-[14ch] font-fell text-[clamp(2.9rem,8vw,6rem)] leading-[0.98] tracking-[-0.02em]">
            Part of this letter <em>is missing.</em>
          </h1>
          <p className="mx-auto mt-7 max-w-md text-xl leading-relaxed text-ivory/80">
            The whole letter travels inside its link, and this link isn’t complete. Some apps cut long links short. Ask whoever sent it to send it again.
          </p>
          <Cta href="/" className="mt-10">
            Write a letter instead
          </Cta>
        </div>
      </main>
    </>
  );
}
