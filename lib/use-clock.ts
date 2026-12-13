"use client";

import { useSyncExternalStore } from "react";
import { BUILT_YEAR, comingYear } from "./time";

const tick = (cb: () => void) => {
  const id = setInterval(cb, 250);
  return () => clearInterval(id);
};

/** The year that comes next. At midnight on January 1 it moves on by itself. */
export const useYear = () => useSyncExternalStore(tick, comingYear, () => BUILT_YEAR);

/** Milliseconds left, changing once a second. Null until the page is live. */
export const useRemaining = (target: number | null) =>
  useSyncExternalStore<number | null>(
    tick,
    () => (target === null ? null : Math.max(0, Math.ceil((target - Date.now()) / 1000) * 1000)),
    () => null,
  );
