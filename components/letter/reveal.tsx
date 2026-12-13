"use client";

import { motion, useMotionValue, useTransform } from "motion/react";
import { useStill } from "@/lib/use-still";
import { useEffect, useRef, useState } from "react";
import type { Letter } from "@/lib/seal";
import { INOUT, sequence } from "@/lib/sequence";
import { longDay } from "@/lib/time";
import { bell, paper, setSound, soundOn, stamp } from "@/lib/sound";
import { Words } from "./sheet";
import { STAGE, Stage, useStage } from "./stage";

// A few words deserve bigger handwriting.
const sizeFor = (message: string) => (Array.from(message).length < 160 ? "clamp(1.4rem, 5.6cqw, 1.9rem)" : "clamp(1.25rem, 4.2cqw, 1.6rem)");

/**
 * Breaks the seal. The same scene as sealing a letter, played backwards: the
 * wax cracks, the flap lifts, the letter comes out and unfolds.
 */
export function Reveal({ letter, onClose, children }: { letter: Letter; onClose: () => void; /** Shown under the open letter. */ children?: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [sound, toggleSound] = useState(soundOn);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
      <dialog
        ref={dialog}
        aria-label="The letter"
        onClose={onClose}
        className="grain fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-x-clip overflow-y-auto bg-night p-0 text-ivory"
      >
        <Scene letter={letter}>{children}</Scene>
        <div className="fixed inset-x-0 top-0 z-50 flex justify-between px-5 py-6 sm:px-10">
          <button
            type="button"
            aria-pressed={sound}
            className="quiet-link text-ash"
            onClick={() => {
              setSound(!sound);
              toggleSound(!sound);
            }}
          >
            Sound {sound ? "on" : "off"}
          </button>
          <button type="button" className="quiet-link text-ash" onClick={() => dialog.current?.close()}>
            Close
          </button>
        </div>
      </dialog>
  );
}

function Scene({ letter, children }: { letter: Letter; children?: React.ReactNode }) {
  const still = useStill();
  const size = sizeFor(letter.message);
  const v = useStage(true);
  const arrive = useMotionValue(0);
  const crack = useMotionValue(0);
  const lamp = useMotionValue(0.35);
  const [flat, setFlat] = useState(false);
  const skip = useRef(() => {});
  const sheet = useRef<HTMLElement>(null);

  const fall = useTransform(arrive, [0, 1], ["-14vh", "0vh"]);
  const tilt = useTransform(arrive, [0, 1], [-7, 0]);
  const left = useTransform(crack, [0, 0.2, 1], ["translate(0%,0%) rotate(0deg)", "translate(-3%,0%) rotate(-3deg)", "translate(-46%,95%) rotate(-48deg)"]);
  const right = useTransform(crack, [0, 0.2, 1], ["translate(0%,0%) rotate(0deg)", "translate(3%,0%) rotate(2deg)", "translate(50%,110%) rotate(56deg)"]);
  const waxOpacity = useTransform(crack, [0, 0.55, 1], [1, 1, 0]);

  useEffect(() => {
    const scene = sequence();
    const { to, pause, stopped } = scene;
    skip.current = scene.skip;
    if (still) scene.skip();
    // React runs effects twice in development, so always start from a sealed envelope.
    for (const [value, start] of [[v.flap, 0], [v.bottom, 1], [v.top, 1], [v.letterY, 14], [v.letterScale, 0.9], [v.letterOpacity, 0], [v.envY, 0], [arrive, 0], [crack, 0]] as const) value.set(start);
    void (async () => {
      await to(arrive, 1, 0.9);
      await pause(0.45);
      if (stopped()) return;
      stamp();
      navigator.vibrate?.(25);
      void to(lamp, 1, 1.8);
      await to(crack, 0.2, 0.16);
      await pause(0.22);
      void to(crack, 1, 0.75, [0.5, 0, 0.9, 0.6]);
      await pause(0.4);
      if (stopped()) return;
      v.letterOpacity.set(1);
      paper(0.7);
      await to(v.flap, 1, 1.0, INOUT);
      await pause(0.1);
      paper(0.9);
      await to(v.letterY, -124, 1.2, INOUT);
      void to(v.envY, 130, 1.25, INOUT);
      void to(v.letterScale, 1, 1.1);
      await to(v.letterY, 0, 1.15, INOUT);
      paper(0.7);
      await to(v.top, 0, 0.95, INOUT);
      paper(0.8);
      await to(v.bottom, 0, 0.95, INOUT);
      if (stopped()) return;
      bell();
      setFlat(true);
    })();
    return scene.stop;
    // Plays once for each letter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (flat) sheet.current?.focus({ preventScroll: true });
  }, [flat]);

  const half = (clipPath: string, transform: typeof left) => (
    <motion.img src="/art/wax-seal.webp" alt="" className="absolute inset-0 w-full" style={{ clipPath, transform, opacity: waxOpacity }} />
  );

  return (
    <>
      <motion.div
        aria-hidden
        style={{ opacity: lamp }}
        className="fixed top-1/2 left-1/2 h-[130vmin] w-[150vmin] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,rgb(224_160_90/.34),rgb(217_140_70/.08)_55%,transparent)]"
      />
      {!flat && (
        <div className="fixed inset-0 grid place-items-center overflow-hidden" aria-hidden>
          <motion.div style={{ y: fall, rotate: tilt, opacity: arrive, width: STAGE }}>
            <Stage
              v={v}
              letter={letter}
              size={size}
              seal={
                <div className="relative aspect-square">
                  {half("polygon(0 0, 54% 0, 47% 22%, 56% 41%, 45% 60%, 54% 79%, 48% 100%, 0 100%)", left)}
                  {half("polygon(54% 0, 100% 0, 100% 100%, 48% 100%, 54% 79%, 45% 60%, 56% 41%, 47% 22%)", right)}
                </div>
              }
            />
          </motion.div>
        </div>
      )}
      {/* The flat sheet, now a real one that can grow. It starts exactly where the unfolding ended. */}
      <div className={flat ? "relative" : "invisible absolute"} style={{ paddingTop: `calc(50dvh - ${STAGE} * 0.6735)` }}>
        <div className="@container mx-auto" style={{ width: `calc(${STAGE} * 0.92)` }}>
          <article ref={sheet} tabIndex={-1} className="paper min-h-[136.96cqw] pb-[9cqw] shadow-[0_40px_70px_-10px_rgb(0_0_0/.8)] outline-none">
            <Words letter={letter} size={size} />
          </article>
          {flat && (
            <motion.div initial={still ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.2 }} className="pt-8 pb-16">
              <p className="text-ash">
                Written {letter.from && `by ${letter.from} `}on {longDay(letter.day)}
              </p>
              {children}
            </motion.div>
          )}
        </div>
      </div>
      {!flat && (
        <button type="button" onClick={() => skip.current()} className="quiet-link fixed bottom-7 left-1/2 z-50 -translate-x-1/2 text-ash">
          Skip
        </button>
      )}
    </>
  );
}
