"use client";

import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useStill } from "@/lib/use-still";
import { useRef } from "react";

/** A passage that lights up word by word as it is scrolled through. */
export function ScrollWords({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.5"] });
  const words = text.split(" ");
  return (
    <p ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((w, i) => (
          <Word key={i} p={scrollYProgress} from={i / words.length} to={(i + 4) / (words.length + 3)}>
            {w}
          </Word>
        ))}
      </span>
    </p>
  );
}

function Word({ p, from, to, children }: { p: MotionValue<number>; from: number; to: number; children: string }) {
  const still = useStill();
  const opacity = useTransform(p, [from, to], [0.16, 1]);
  return <motion.span style={{ opacity: still ? 1 : opacity }}>{children} </motion.span>;
}
