"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import type { Stats } from "@/lib/letter";
import { OPENS_AT, phaseAt, type Phase } from "@/lib/time";

type Live = { stats: Omit<Stats, "now"> | null; phase: Phase; target: number; clock: () => number };
const LiveContext = createContext<Live | null>(null);

/**
 * Keeps real numbers on screen and notices when a date passes. The server
 * decides the phase. This asks it to render again once the time comes.
 */
export function LiveProvider({ initial, phase, children }: { initial: Stats | null; phase: Phase; children: React.ReactNode }) {
  const router = useRouter();
  const [stats, setStats] = useState<Live["stats"]>(initial);
  const skew = useRef(0);
  const clock = useCallback(() => Date.now() + skew.current, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const tick = async () => {
      if (!document.hidden) {
        try {
          const res = await fetch("/api/stats");
          if (res.ok) {
            const s = (await res.json()) as Stats;
            if (stopped) return;
            setStats(s);
            // Cached answers can be half a minute old, so only fix clocks that are really wrong.
            const off = s.now - Date.now();
            skew.current = Math.abs(off) > 90_000 ? off : 0;
          }
        } catch {
          // Offline. Keep the last real numbers.
        }
      }
      if (stopped) return;
      const t = Date.now() + skew.current;
      if (phaseAt(t) !== phase) router.refresh();
      const left = OPENS_AT - t;
      // Near the moment, check sooner, with some spread so browsers don't all ask at once.
      const wait = phase === "collecting" && left < 40_000 ? Math.max(left, 2000) + Math.random() * 3000 : 30_000;
      timer = setTimeout(tick, wait);
    };
    tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [phase, router]);

  const value = useMemo(
    () => ({ stats, phase, clock, target: OPENS_AT }),
    [stats, phase, clock],
  );
  return <LiveContext value={value}>{children}</LiveContext>;
}

export function useLive() {
  const v = useContext(LiveContext);
  if (!v) throw new Error("useLive needs a LiveProvider");
  return v;
}

const subscribe = (cb: () => void) => {
  const id = setInterval(cb, 250);
  return () => clearInterval(id);
};

/** Milliseconds left, changing once a second. Null until the page is live. */
export function useRemaining() {
  const { clock, target } = useLive();
  return useSyncExternalStore<number | null>(
    subscribe,
    () => Math.max(0, Math.ceil((target - clock()) / 1000) * 1000),
    () => null,
  );
}
