"use client";

import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useStill } from "@/lib/use-still";
import { useEffect } from "react";

/** The addressed envelope. Falls into the light, then follows the pointer a little. */
export function HeroEnvelope({ src = "/art/envelope-front.webp", alt = "An old envelope, stamped and postmarked, addressed to whoever is still here on January 1st, 2027, Earth.", className }: { src?: string; alt?: string; className?: string }) {
  const still = useStill();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const opts = { stiffness: 50, damping: 16 };
  const rotateY = useSpring(useTransform(x, [-1, 1], [-13, 13]), opts);
  const rotateX = useSpring(useTransform(y, [-1, 1], [9, -9]), opts);
  const sheen = useTransform(x, [-1, 1], ["20%", "80%"]);
  const light = useTransform(sheen, (v) => `radial-gradient(60% 90% at ${v} 0%, rgb(255 236 196 / .30), transparent 70%)`);

  useEffect(() => {
    if (still || !matchMedia("(hover: hover)").matches) return;
    const move = (e: PointerEvent) => {
      x.set((e.clientX / innerWidth) * 2 - 1);
      y.set((e.clientY / innerHeight) * 2 - 1);
    };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, [still, x, y]);

  return (
    <div className={className} style={{ perspective: 1400 }}>
      <div aria-hidden className="absolute -inset-[35%] bg-[radial-gradient(closest-side,rgb(224_156_84/.34),rgb(217_150_80/.09)_55%,transparent)]" />
      <motion.div
        initial={still ? false : { y: -120, rotate: -19, opacity: 0, scale: 1.12 }}
        animate={{ y: 0, rotate: -7, opacity: 1, scale: 1 }}
        transition={{ duration: 2.1, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="drift">
          <motion.div className="relative" style={{ rotateX, rotateY }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt}
              width={1200}
              height={800}
              fetchPriority="high"
              className="block h-auto w-full drop-shadow-[0_40px_50px_rgb(0_0_0/.65)]"
            />
            <motion.div aria-hidden className="absolute inset-0 rounded-md" style={{ background: light }} />
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
