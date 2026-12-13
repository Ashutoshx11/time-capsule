"use client";

import { animate, type MotionValue } from "motion/react";

export type Ease = readonly [number, number, number, number];
export const SETTLE: Ease = [0.22, 1, 0.36, 1];
export const INOUT: Ease = [0.65, 0, 0.35, 1];

/** A scene played step by step. It can be skipped to the end, or stopped. */
export function sequence() {
  let stopped = false;
  let hurry = false;
  let hurried = () => {};
  let skipped = new Promise<void>((r) => (hurried = r));
  const playing = new Set<{ stop: () => void }>();
  return {
    stopped: () => stopped,
    hurrying: () => hurry,
    skip() {
      hurry = true;
      hurried();
    },
    /** Back to normal speed, when what comes next still needs to be seen. */
    slow() {
      hurry = false;
      skipped = new Promise<void>((r) => (hurried = r));
    },
    stop() {
      stopped = true;
      playing.forEach((a) => a.stop());
    },
    pause: (seconds: number) => (hurry ? Promise.resolve() : Promise.race([new Promise<void>((r) => setTimeout(r, seconds * 1000)), skipped])),
    async to(value: MotionValue<number>, target: number, duration: number, ease: Ease = SETTLE) {
      if (stopped) return;
      if (hurry) return void value.set(target);
      const a = animate(value, target, { duration, ease: [...ease] });
      playing.add(a);
      await Promise.race([a, skipped.then(() => stopped || (a.stop(), value.set(target)))]);
      playing.delete(a);
    },
  };
}
