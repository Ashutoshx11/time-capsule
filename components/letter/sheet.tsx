"use client";

import { motion, useTransform, type MotionValue } from "motion/react";
import { dear, type Draft } from "@/lib/draft";

/** The words exactly as they sit on the paper, so folded and flat sheets match. */
export function Words({ letter: { message, to, from }, size }: { letter: Draft; size: string }) {
  return (
    <div dir="auto" className="px-[9cqw] pt-[8cqw] font-hand leading-[1.55] wrap-break-word whitespace-pre-wrap" style={{ fontSize: size }}>
      {dear(to)}
      {"\n"}
      {message}
      {from && `\n\n${from}`}
    </div>
  );
}

/** One sheet cut into three panels that fold like a real letter. 0 is flat, 1 is folded. */
export function Sheet({ letter, size, bottom, top }: { letter: Draft; size: string; bottom: MotionValue<number>; top: MotionValue<number> }) {
  const rotateBottom = useTransform(bottom, [0, 1], [0, 179.5]);
  const rotateTop = useTransform(top, [0, 1], [0, -179.5]);
  const shadeB = useTransform(bottom, [0, 0.5, 1], [0, 0.3, 0.06]);
  const shadeT = useTransform(top, [0, 0.5, 1], [0, 0.3, 0.02]);

  const panel = (i: number) => (
    <div className="absolute inset-0 overflow-hidden backface-hidden">
      <div className="paper absolute inset-x-0 h-[300%]" style={{ top: `${-i * 100}%` }}>
        <Words letter={letter} size={size} />
      </div>
    </div>
  );
  const reverse = <div className="paper absolute inset-0 brightness-95 backface-hidden" style={{ transform: "rotateX(180deg)" }} />;
  const shade = (v: MotionValue<number>) => <motion.div className="pointer-events-none absolute inset-0 bg-black backface-hidden" style={{ opacity: v }} />;

  return (
    <div className="@container w-full drop-shadow-[0_20px_26px_rgb(0_0_0/.45)]">
      <div className="relative aspect-[92/42] transform-3d" style={{ transform: "perspective(1800px)" }}>
        {panel(1)}
        <motion.div className="absolute inset-x-0 top-full h-full origin-top transform-3d" style={{ rotateX: rotateBottom, z: 1 }}>
          {panel(2)}
          {reverse}
          {shade(shadeB)}
        </motion.div>
        <motion.div className="absolute inset-x-0 bottom-full h-full origin-bottom transform-3d" style={{ rotateX: rotateTop, z: 2 }}>
          {panel(0)}
          {reverse}
          {shade(shadeT)}
        </motion.div>
      </div>
    </div>
  );
}
