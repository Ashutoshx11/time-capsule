"use client";

import { AnimatedNumber } from "@/components/vengeance/animated-number";
import { cn } from "@/lib/utils";
import { useLive } from "./live";

/** Real numbers or a dash. Never a guess. */
export function Tally({ of, label, inline, className }: { of: "letters" | "countries"; label: [one: string, many: string]; inline?: boolean; className?: string }) {
  const { stats } = useLive();
  const n = stats && (of === "letters" ? stats.total : Object.keys(stats.countries).length);
  if (inline) {
    return (
      <p className={cn("label text-ash", className)}>
        <span className="text-ivory">{n === null ? "—" : n.toLocaleString("en-US")}</span> {n === 1 ? label[0] : label[1]}
      </p>
    );
  }
  return (
    <div className={className}>
      <div className="font-mono text-[clamp(1.9rem,4.6vw,3.4rem)] leading-none text-ivory">
        {n === null ? <span aria-label="unavailable">—</span> : <AnimatedNumber value={n} />}
      </div>
      <p className="label mt-2.5 text-[0.68rem] text-smoke">{n === 1 ? label[0] : label[1]}</p>
    </div>
  );
}
