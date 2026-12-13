"use client";

import { motion, useMotionValue, useTransform } from "motion/react";
import { useState } from "react";
import { Envelope } from "@/components/envelope";
import { Sheet } from "./sheet";

/** Width of the envelope. Short windows get a smaller one, so a flat sheet always fits. */
export const STAGE = "min(86vw, 35rem, 70dvh)";

/** Everything that moves when a letter goes into its envelope, or comes out. */
export function useStage(folded: boolean) {
  const flap = useMotionValue(folded ? 0 : 1);
  const bottom = useMotionValue(folded ? 1 : 0);
  const top = useMotionValue(folded ? 1 : 0);
  const letterY = useMotionValue(folded ? 14 : 0);
  const letterScale = useMotionValue(folded ? 0.9 : 1);
  const letterOpacity = useMotionValue(0);
  const envY = useMotionValue(folded ? 0 : 130);
  // One object for the life of the component, so scenes can hold on to it.
  return useState(() => ({ flap, bottom, top, letterY, letterScale, letterOpacity, envY }))[0];
}

/** The envelope and the sheet. The sheet slides between the lining and the pocket. */
export function Stage({ v, seal, message, name, size }: { v: ReturnType<typeof useStage>; seal: React.ReactNode; message: string; name: string | null; size: string }) {
  const envYvh = useTransform(v.envY, (y) => `${y}vh`);
  // The envelope can leave the screen while the letter stays where it is.
  const stay = useTransform(v.envY, (y) => `${-y}vh`);
  const letterPct = useTransform(v.letterY, (y) => `${y}%`);
  return (
    <motion.div style={{ y: envYvh }} className="pointer-events-none">
      <Envelope flap={v.flap} className="drop-shadow-[0_40px_40px_rgb(0_0_0/.6)]" seal={seal}>
        <motion.div style={{ y: stay }} className="absolute inset-0">
          <motion.div className="absolute inset-x-[4%] top-[12%]" style={{ y: letterPct, scale: v.letterScale, opacity: v.letterOpacity }}>
            <Sheet message={message} name={name} size={size} bottom={v.bottom} top={v.top} />
          </motion.div>
        </motion.div>
      </Envelope>
    </motion.div>
  );
}
