"use client";

import { AnimatePresence, motion } from "motion/react";
import { split } from "@/lib/time";
import { cn } from "@/lib/utils";
import { useRemaining } from "./live";

function Roll({ value, pad }: { value: number; pad: number }) {
  return (
    <span className="inline-flex">
      {Array.from(String(value).padStart(pad, "0")).map((d, i, all) => (
        <span key={all.length - i} className="relative inline-block w-[0.6em] overflow-hidden">
          <span className="invisible">0</span>
          <AnimatePresence initial={false}>
            <motion.span
              key={d}
              className="absolute inset-0 text-center"
              initial={{ y: "-70%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "70%", opacity: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              {d}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

export function Countdown({ label, className, digits }: { label: string; className?: string; digits?: string }) {
  const left = useRemaining();
  const t = left === null ? null : split(left);
  const parts = [
    ["days", t?.days, 2],
    ["hrs", t?.hours, 2],
    ["min", t?.minutes, 2],
    ["sec", t?.seconds, 2],
  ] as const;
  return (
    <div className={cn("font-mono", className)} role="timer" aria-label={t ? `${label}: ${t.days} days, ${t.hours} hours, ${t.minutes} minutes` : label}>
      <p className="label text-ash">{left === 0 ? "Breaking the seals…" : label}</p>
      <div aria-hidden className={cn("mt-3 flex items-baseline gap-[0.55em] text-[clamp(1.9rem,4.6vw,3.4rem)] leading-none text-champagne", digits)}>
        {parts.map(([unit, value, pad]) => (
          <span key={unit} className="flex flex-col gap-2.5">
            {value === undefined ? <span className="opacity-30">--</span> : <Roll value={value} pad={pad} />}
            <span className="label text-[0.68rem] text-smoke">{unit}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
