"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const mq = matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/**
 * Whether someone asked for less motion. Says no while the page hydrates, so
 * the first render matches the server's. Motion's own hook doesn't, and React
 * would leave elements stuck at their hidden starting styles.
 */
export const useStill = () => useSyncExternalStore(subscribe, () => matchMedia(QUERY).matches, () => false);
