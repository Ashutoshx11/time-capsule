"use client";

// From VengeanceUI (MIT, Ashutoshx7), component "animated-number". Changes: sized
// in em so it needs no measuring, handles separators, and reads as one number.
import { motion } from "motion/react";
import { useStill } from "@/lib/use-still";
import { cn } from "@/lib/utils";

const DIGITS = Array.from({ length: 10 }, (_, k) => k);

export function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const text = value.toLocaleString("en-US");
  return (
    <span className={cn("inline-flex leading-none tabular-nums", className)}>
      <span className="sr-only">{text}</span>
      {/* Keyed from the right, so the ones stay the ones when a digit is added. */}
      {Array.from(text).map((ch, i) => (
        <Digit key={text.length - i} ch={ch} />
      ))}
    </span>
  );
}

function Digit({ ch }: { ch: string }) {
  const still = useStill();
  if (!/\d/.test(ch)) return <span aria-hidden>{ch}</span>;
  return (
    <span aria-hidden className="relative inline-block h-[1.2em] overflow-hidden leading-[1.2em]">
      <span className="invisible">{ch}</span>
      <motion.span
        className="absolute inset-x-0 top-0 flex flex-col items-center"
        initial={false}
        animate={{ y: `${Number(ch) * -10}%` }}
        transition={still ? { duration: 0 } : { duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      >
        {DIGITS.map((d) => (
          <span key={d} className="h-[1.2em]">
            {d}
          </span>
        ))}
      </motion.span>
    </span>
  );
}
