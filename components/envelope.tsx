"use client";

import { motion, useTransform, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";

const IMG = "pointer-events-none absolute inset-0 h-full w-full select-none";

/**
 * An envelope in layers, seen from the back. `flap` runs from 0 (closed) to
 * 1 (open). Whatever is passed as children sits between the lining and the pocket.
 */
export function Envelope({
  flap,
  children,
  seal,
  className,
  style,
}: {
  flap: MotionValue<number>;
  children?: React.ReactNode;
  seal?: React.ReactNode;
  className?: string;
  style?: React.ComponentProps<typeof motion.div>["style"];
}) {
  // Past half way the outside of the flap turns away and its lining shows.
  const outer = useTransform(flap, [0, 0.5], [0, 90]);
  const inner = useTransform(flap, [0.5, 1], [-90, 0]);
  const outerOn = useTransform(flap, (v) => (v < 0.5 ? 1 : 0));
  const innerOn = useTransform(flap, (v) => (v >= 0.5 ? 1 : 0));
  return (
    <motion.div className={cn("relative aspect-3/2", className)} style={style}>
      {/* eslint-disable @next/next/no-img-element -- small, pre-sized and layered by hand */}
      <img src="/art/envelope-back.webp" alt="" className={IMG} />
      <motion.img
        src="/art/flap-inside.webp"
        alt=""
        className="pointer-events-none absolute inset-x-0 bottom-full w-full origin-bottom select-none"
        style={{ rotateX: inner, opacity: innerOn, transformPerspective: 1400, marginBottom: -1 }}
      />
      {children}
      <img src="/art/envelope-pocket.webp" alt="" className={cn(IMG, "z-10")} />
      <motion.img
        src="/art/flap-outside.webp"
        alt=""
        className="pointer-events-none absolute inset-x-0 top-0 z-20 w-full origin-top select-none"
        style={{ rotateX: outer, opacity: outerOn, transformPerspective: 1400 }}
      />
      {/* eslint-enable @next/next/no-img-element */}
      {seal && <div className="absolute top-[56.5%] left-1/2 z-30 w-[25%] -translate-x-1/2 -translate-y-1/2">{seal}</div>}
    </motion.div>
  );
}
