"use client";

// From VengeanceUI (MIT, Ashutoshx7), component "stagger-text". Changes: room for
// serif descenders and italics, an accessible copy of the text, plays on mount.
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

export function StaggerText({
  children,
  delay = 0,
  className,
  stagger = 0.035,
  inView = false,
}: {
  children: string;
  delay?: number;
  className?: string;
  stagger?: number;
  inView?: boolean;
}) {
  const words = children.split(" ");
  const trigger = inView
    ? { whileInView: "show", viewport: { once: true, margin: "0px 0px -12% 0px" } }
    : { animate: "show" };
  return (
    <motion.span
      className={cn("inline-block", className)}
      initial="hidden"
      {...trigger}
      variants={{ hidden: {}, show: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
    >
      <span className="sr-only">{children}</span>
      {words.map((word, w) => (
        <span key={w} aria-hidden className="inline-block whitespace-nowrap">
          {Array.from(word).map((ch, i) => (
            <span key={i} className="-my-[0.22em] inline-block overflow-x-visible overflow-y-clip py-[0.22em] align-top">
              <motion.span
                className="inline-block will-change-transform"
                variants={{ hidden: { y: "125%" }, show: { y: "0%", transition: { duration: 1.1, ease: EASE } } }}
              >
                {ch}
              </motion.span>
            </span>
          ))}
          {w < words.length - 1 && <span className="inline-block">&nbsp;</span>}
        </span>
      ))}
    </motion.span>
  );
}
