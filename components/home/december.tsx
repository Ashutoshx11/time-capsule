"use client";

import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef, useState } from "react";
import { Envelope } from "@/components/envelope";

const ACTS = [
  { when: "Until December 31, 2026", title: "We write.", text: "Anyone, anywhere, can leave a letter. You don’t need an account, or even a name." },
  { when: "Until the year turns", title: "We wait.", text: "Each letter is folded, put in an envelope and closed with wax. No visitor can read a word of it." },
  { when: "January 1, 2027", title: "We open it.", text: "At midnight UTC the seals break. Every letter that passed review opens at once, and we find out who we were." },
];

const DAYS = 31;

/** Scroll from the first of December to the first of January. */
export function December() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const flap = useTransform(p, [0.14, 0.27, 0.74, 0.86], [1, 0, 0, 1]);
  const letter = useTransform(p, [0.06, 0.18, 0.82, 0.97], ["-46%", "4%", "4%", "-52%"]);
  const seal = useTransform(p, [0.27, 0.31, 0.72, 0.74], [0, 1, 1, 0]);
  const sealScale = useTransform(p, [0.27, 0.31], [1.7, 1]);
  const light = useTransform(p, [0, 0.22, 0.34, 0.76, 0.95], [0.75, 0.6, 0.12, 0.12, 1]);
  const dim = useTransform(p, [0.2, 0.36, 0.74, 0.88], [1, 0.6, 0.6, 1]);
  const date = useTransform(p, [0.04, 0.78], [0, DAYS]);
  const clip = useTransform(date, (d) => `inset(0 ${100 - (d / DAYS) * 100}% 0 0)`);
  const [day, setDay] = useState(0);
  useMotionValueEvent(date, "change", (d) => setDay(Math.floor(d)));

  return (
    <section ref={ref} className="relative h-[420vh]" aria-label="How the capsule works">
      <div className="sticky top-0 flex h-dvh flex-col overflow-hidden px-5 pt-20 pb-8 sm:px-10 sm:pt-24 sm:pb-10">
        <motion.div
          aria-hidden
          style={{ opacity: light }}
          className="absolute top-[58%] left-1/2 h-[120vmin] w-[150vmin] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,rgb(224_160_90/.34),rgb(217_140_70/.08)_55%,transparent)] lg:left-[66%]"
        />
        <div className="relative grid min-h-0 flex-1 lg:grid-cols-2">
          <div className="relative min-h-[15rem] lg:self-center lg:pb-10">
            {ACTS.map((a, i) => (
              <Act key={a.title} p={p} i={i} {...a} />
            ))}
          </div>
          <div aria-hidden className="relative flex min-h-0 items-end justify-center pb-[6vh] lg:items-center lg:pb-0">
            <motion.div style={{ opacity: dim }} className="w-[min(82vw,52vh,560px)] lg:w-[min(40vw,560px)] lg:translate-y-[12%]">
              <Envelope
                flap={flap}
                className="drop-shadow-[0_40px_40px_rgb(0_0_0/.6)]"
                seal={
                  <motion.div style={{ opacity: seal, scale: sealScale }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/art/wax-seal.webp" alt="" className="w-full" />
                  </motion.div>
                }
              >
                <motion.div style={{ y: letter }} className="paper absolute inset-x-[5%] top-[6%] bottom-[5%] px-[8%] pt-[5%] font-hand text-[clamp(1rem,2.6vw,1.9rem)] leading-[1.5]">
                  Dear future,
                  <span className="mt-[2%] block text-[0.82em]">we were here.</span>
                </motion.div>
              </Envelope>
            </motion.div>
          </div>
        </div>
        <div className="relative">
          <div className="label flex justify-between text-[0.7rem] text-smoke">
            <span>Dec 1</span>
            <span className="text-champagne" aria-hidden>
              {day >= DAYS ? "January 1, 2027" : `December ${day + 1}, 2026`}
            </span>
            <span>Jan 1</span>
          </div>
          <div aria-hidden className="relative mt-3 h-8">
            <Ticks className="text-ivory/20" />
            <motion.div style={{ clipPath: clip }} className="absolute inset-0">
              <Ticks className="text-amber" />
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** A ruler for the month. A tall line for each day, short ones for the hours between. */
function Ticks({ className }: { className?: string }) {
  const lines = (perDay: number) => Array.from({ length: DAYS * perDay + 1 }, (_, i) => `M${((i / perDay) * 1458) / DAYS + 1} 32V${i % perDay ? 20 : 4}`).join("");
  return (
    <svg viewBox="0 0 1460 32" preserveAspectRatio="none" className={`absolute inset-0 h-full w-full ${className}`}>
      <path className="max-sm:hidden" d={lines(8)} stroke="currentColor" vectorEffect="non-scaling-stroke" strokeWidth="1" />
      <path className="sm:hidden" d={lines(2)} stroke="currentColor" vectorEffect="non-scaling-stroke" strokeWidth="1" />
    </svg>
  );
}

function Act({ p, i, when, title, text }: { p: MotionValue<number>; i: number; when: string; title: string; text: string }) {
  const stops = [
    [0, 0.2, 0.27],
    [0.3, 0.37, 0.68, 0.74],
    [0.77, 0.85, 1],
  ][i];
  const opacity = useTransform(p, stops, [[1, 1, 0], [0, 1, 1, 0], [0, 1, 1]][i]);
  const y = useTransform(p, stops, [[0, 0, -40], [40, 0, 0, -40], [40, 0, 0]][i]);
  return (
    <motion.div style={{ opacity, y }} className="absolute inset-x-0 top-0 lg:top-1/2 lg:-mt-40">
      <p className="label text-amber">{when}</p>
      <h2 className="mt-3 font-fell text-[clamp(3.4rem,9.5vw,8rem)] leading-[0.95] tracking-[-0.02em] italic">{title}</h2>
      <p className="mt-4 max-w-[26rem] text-[1.15rem] leading-relaxed text-ivory/80 sm:text-xl">{text}</p>
    </motion.div>
  );
}
