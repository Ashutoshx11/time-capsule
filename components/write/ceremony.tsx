"use client";

import { animate, AnimatePresence, motion, useMotionValue, useTransform } from "motion/react";
import { useStill } from "@/lib/use-still";
import { useEffect, useRef, useState } from "react";
import { STAGE, Stage, useStage } from "@/components/letters/stage";
import { AnimatedNumber } from "@/components/vengeance/animated-number";
import type { Draft } from "@/lib/draft";
import { lengthOf, type Receipt } from "@/lib/letter";
import { INOUT, sequence, SETTLE } from "@/lib/sequence";
import { bell, paper, stamp } from "@/lib/sound";
import { capsuleNo } from "@/lib/time";

/**
 * Fold, envelope, wax, number, flight. The wax only goes on after the server
 * has really stored the letter. If it can't, the letter unfolds again.
 */
export function Ceremony({
  draft,
  sending,
  total,
  onDone,
  onFail,
}: {
  draft: Draft;
  sending: Promise<Receipt>;
  total: number | null;
  onDone: (r: Receipt) => void;
  onFail: (e: unknown) => void;
}) {
  const still = useStill();
  const v = useStage(false);
  const wax = useMotionValue(0);
  const jolt = useMotionValue(0);
  const flight = useMotionValue(0);
  const halo = useMotionValue(0);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [line, setLine] = useState<"waiting" | "sealed" | null>(null);
  const [flying, setFlying] = useState(false);
  const skip = useRef<() => void>(() => {});
  const root = useRef<HTMLDivElement>(null);

  const lamp = useTransform(halo, (v) => 0.45 + v * 0.55);
  const waxScale = useTransform(wax, [0, 1], [2.1, 1]);
  const waxOpacity = useTransform(wax, [0, 0.35], [0, 1]);
  const scale = useTransform(flight, [0, 1], [1, 0.1]);
  const rise = useTransform(flight, [0, 0.35, 1], ["0vh", "4vh", "-23vh"]);
  const turn = useTransform(flight, [0, 0.5, 1], [0, -9, 7]);

  useEffect(() => {
    root.current?.focus();
    const scene = sequence();
    const { to, pause, stopped: gone } = scene;
    skip.current = scene.skip;

    (async () => {
      if (still) {
        const r = await sending;
        if (!gone()) onDone(r);
        return;
      }
      sending.catch(() => {}); // Handled below, once the letter is in the envelope.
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

      let r: Receipt;
      try {
        r = await sending;
      } catch (e) {
        setLine(null);
        scene.slow();
        await Promise.all([to(v.letterY, -124, 0.6), to(v.envY, 130, 0.9)]);
        if (!gone()) onFail(e);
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
      setReceipt(r);
      setLine("sealed");
      await pause(2.3);
      setLine(null);
      setFlying(true);
      bell();
      await to(flight, 1, 2.6, [0.6, 0, 0.2, 1]);
      await pause(2.2);
      if (!gone()) onDone(r);
    })().catch((e) => !gone() && onFail(e));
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
  const others = Math.min(total ?? 0, FIELD.length);
  return (
    <div ref={root} tabIndex={-1} className="fixed inset-0 z-40 overflow-hidden outline-none" aria-label="Your letter is being sealed">
      <motion.div
        aria-hidden
        style={{ opacity: lamp }}
        className="absolute top-1/2 left-1/2 h-[130vmin] w-[150vmin] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,rgb(224_160_90/.36),rgb(217_140_70/.09)_55%,transparent)]"
      />

      {/* One envelope for each letter already in the capsule, up to what fits. */}
      <div aria-hidden className="absolute inset-0">
        {flying &&
          FIELD.slice(0, others).map(([x, y, s], i) => (
            <motion.img
              key={i}
              src="/art/envelope-mini.webp"
              alt=""
              className="absolute w-[max(5vw,44px)]"
              style={{ left: `${x}%`, top: `${y}%`, rotate: (i % 7) * 5 - 15 }}
              initial={{ opacity: 0, scale: s * 0.6, y: 40 }}
              animate={{ opacity: 0.28 + s * 0.5, scale: s, y: 0 }}
              transition={{ duration: 2.2, delay: 0.5 + (i % 12) * 0.09, ease: [...SETTLE] }}
            />
          ))}
      </div>

      <motion.div style={{ scale, y: rise, rotate: turn }} className="absolute inset-0 grid place-items-center">
        <motion.div style={{ y: jolt, width: STAGE }} className="relative">
          <Stage
            v={v}
            message={draft.message}
            name={draft.name || null}
            size={`${size}cqw`}
            seal={
              <motion.div style={{ scale: waxScale, opacity: waxOpacity }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/art/wax-seal.webp" alt="" className="w-full" />
              </motion.div>
            }
          />
        </motion.div>
      </motion.div>

      <div className="absolute inset-x-0 bottom-[9vh] px-6 text-center" role="status" aria-live="polite">
        <AnimatePresence mode="wait">
          {line === "waiting" && (
            <motion.p key="w" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 1 } }} exit={{ opacity: 0 }} className="font-fell text-2xl text-ivory/80 italic">
              Warming the wax…
            </motion.p>
          )}
          {line === "sealed" && receipt && (
            <motion.div key="s" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
              <p className="label text-ash">Capsule</p>
              <p className="mt-1 font-mono text-[clamp(2rem,6vw,3.2rem)] text-champagne">{capsuleNo(receipt.number)}</p>
            </motion.div>
          )}
          {flying && total !== null && (
            <motion.div key="f" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.7 }}>
              <Arrived total={total} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <button type="button" onClick={() => skip.current()} className="quiet-link absolute top-6 right-6 text-ash sm:right-10">
        Skip
      </button>
    </div>
  );
}

function Arrived({ total }: { total: number }) {
  const [n, setN] = useState(total);
  useEffect(() => {
    const t = setTimeout(() => setN(total + 1), 1700);
    return () => clearTimeout(t);
  }, [total]);
  return (
    <>
      <p className="font-mono text-[clamp(2.4rem,8vw,4.4rem)] text-ivory">
        <AnimatedNumber value={n} />
      </p>
      <p className="label mt-3 text-ash">{n === 1 ? "letter to the future" : "letters to the future"}</p>
    </>
  );
}

// Fixed places around the edges, so the centre stays clear for the new letter.
const FIELD: [number, number, number][] = Array.from({ length: 64 }, (_, i) => {
  const a = i * 2.39996;
  const r = 0.52 + 0.48 * Math.sqrt((i + 1) / 64);
  return [47 + Math.cos(a) * r * 50, 40 + Math.sin(a) * r * 44, 0.35 + ((i * 37) % 64) / 100];
});
