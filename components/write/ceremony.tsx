"use client";

import { animate, AnimatePresence, motion, useMotionValue, useTransform } from "motion/react";
import { useStill } from "@/lib/use-still";
import { useEffect, useRef, useState } from "react";
import { STAGE, Stage, useStage } from "@/components/letter/stage";
import { lengthOf, type Draft } from "@/lib/draft";
import { INOUT, sequence } from "@/lib/sequence";
import { bell, paper, stamp } from "@/lib/sound";
import { useYear } from "@/lib/use-clock";

/**
 * Fold, envelope, wax. The wax only goes on once the letter is really locked.
 * If that fails, the letter comes back out.
 */
export function Ceremony({
  draft,
  sealing,
  onDone,
  onFail,
}: {
  draft: Draft;
  sealing: Promise<string>;
  onDone: (hash: string) => void;
  onFail: () => void;
}) {
  const still = useStill();
  const year = useYear();
  const v = useStage(false);
  const wax = useMotionValue(0);
  const jolt = useMotionValue(0);
  const halo = useMotionValue(0);
  const [line, setLine] = useState<"waiting" | "sealed" | null>(null);
  const skip = useRef<() => void>(() => {});
  const root = useRef<HTMLDivElement>(null);

  const lamp = useTransform(halo, (v) => 0.45 + v * 0.55);
  const waxScale = useTransform(wax, [0, 1], [2.1, 1]);
  const waxOpacity = useTransform(wax, [0, 0.35], [0, 1]);

  useEffect(() => {
    root.current?.focus();
    const scene = sequence();
    const { to, pause, stopped: gone } = scene;
    skip.current = scene.skip;

    (async () => {
      if (still) {
        const r = await sealing;
        if (!gone()) onDone(r);
        return;
      }
      sealing.catch(() => {}); // Handled below, once the letter is in the envelope.
      await to(v.letterOpacity, 1, 0.5);
      await pause(0.9);
      if (gone()) return;
      paper(0.8);
      await to(v.bottom, 1, 0.95, INOUT);
      paper(0.7);
      await to(v.top, 1, 0.95, INOUT);
      if (gone()) return;
      void to(v.letterScale, 0.9, 1.1);
      void to(v.letterY, -124, 1.1);
      await to(v.envY, 0, 1.2);
      paper(0.9);
      await to(v.letterY, 14, 1.25, INOUT);
      setLine("waiting");

      let r: string;
      try {
        r = await sealing;
      } catch {
        setLine(null);
        scene.slow();
        await Promise.all([to(v.letterY, -124, 0.6), to(v.envY, 130, 0.9)]);
        if (!gone()) onFail();
        return;
      }
      if (gone()) return;
      paper(0.6);
      await to(v.flap, 0, 1.0, INOUT);
      v.letterOpacity.set(0);
      await pause(0.25);
      void to(halo, 1, 0.3);
      await to(wax, 1, 0.42, [0.7, 0, 0.9, 0.4]);
      stamp();
      navigator.vibrate?.(35);
      void to(halo, 0.35, 1.6);
      if (!scene.hurrying()) await animate(jolt, [0, 9, -3, 0], { duration: 0.45 });
      bell();
      setLine("sealed");
      await pause(2.6);
      if (!gone()) onDone(r);
    })().catch(() => !gone() && onFail());
    return scene.stop;
    // Runs once. Everything it needs is fixed when the ceremony starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (still) {
    return (
      <div ref={root} tabIndex={-1} role="status" className="grid min-h-dvh place-items-center font-fell text-3xl italic outline-none">
        Sealing your letter…
      </div>
    );
  }

  // The whole letter has to fit on one sheet, so long ones are written smaller.
  const n = lengthOf(draft.message);
  const size = n < 140 ? 4.6 : n < 320 ? 3.7 : n < 700 ? 2.9 : n < 1200 ? 2.3 : 1.9;
  return (
    <div ref={root} tabIndex={-1} className="fixed inset-0 z-40 overflow-hidden outline-none" aria-label="Your letter is being sealed">
      <motion.div
        aria-hidden
        style={{ opacity: lamp }}
        className="absolute top-1/2 left-1/2 h-[130vmin] w-[150vmin] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,rgb(224_160_90/.36),rgb(217_140_70/.09)_55%,transparent)]"
      />

      <div className="absolute inset-0 grid place-items-center">
        <motion.div style={{ y: jolt, width: STAGE }} className="relative">
          <Stage
            v={v}
            letter={draft}
            size={`${size}cqw`}
            seal={
              <motion.div style={{ scale: waxScale, opacity: waxOpacity }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/art/wax-seal.webp" alt="" className="w-full" />
              </motion.div>
            }
          />
        </motion.div>
      </div>

      <div className="absolute inset-x-0 bottom-[9vh] px-6 text-center" role="status" aria-live="polite">
        <AnimatePresence mode="wait">
          {line === "waiting" && (
            <motion.p key="w" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 1 } }} exit={{ opacity: 0 }} className="font-fell text-2xl text-ivory/80 italic">
              Warming the wax…
            </motion.p>
          )}
          {line === "sealed" && (
            <motion.p key="s" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }} className="font-fell text-[clamp(1.9rem,5vw,3rem)] text-champagne italic">
              Sealed until {year}.
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <button type="button" onClick={() => skip.current()} className="quiet-link absolute top-6 right-6 text-ash sm:right-10">
        Skip
      </button>
    </div>
  );
}
