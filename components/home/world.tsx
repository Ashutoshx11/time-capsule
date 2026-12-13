"use client";

import Link from "next/link";
import { Globe } from "@/components/globe";
import { useLive } from "@/components/live/live";
import { Tally } from "@/components/live/tally";
import { countryName } from "@/lib/letter";

const NONE: Record<string, number> = {};

export function World() {
  const { stats, phase } = useLive();
  const countries = stats?.countries ?? NONE;
  const list = Object.entries(countries).sort((a, b) => b[1] - a[1]);
  const unplaced = stats ? stats.total - list.reduce((sum, [, n]) => sum + n, 0) : 0;
  const empty = stats?.total === 0;
  return (
    <section id="capsule" className="relative overflow-hidden py-28 sm:py-40" aria-labelledby="world-title">
      <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-y-14 px-5 sm:px-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="relative z-10">
          <h2 id="world-title" className="font-fell text-[clamp(2.9rem,6.4vw,5.8rem)] leading-[0.98] tracking-[-0.02em]">
            Strangers, <br />
            <em>all at once.</em>
          </h2>
          <p className="mt-6 max-w-[25rem] text-[1.15rem] leading-relaxed text-ivory/80 sm:text-xl">
            {empty && phase === "collecting"
              ? "Nobody has written yet. The first light on this globe could be yours."
              : "Each light is someone who sat down and wrote. We know the country only if they chose to tell us."}
          </p>
          <div className="mt-11 flex gap-12">
            <Tally of="letters" label={["letter sealed", "letters sealed"]} />
            <Tally of="countries" label={["country", "countries"]} />
          </div>
          {list.length > 0 && (
            <details className="mt-9 max-w-sm">
              <summary className="quiet-link w-fit list-none text-ash">See the list of countries</summary>
              <ul className="mt-4 max-h-64 overflow-y-auto pr-4 font-mono text-sm">
                {list.map(([code, n]) => (
                  <li key={code} className="flex justify-between border-b border-ivory/10 py-2">
                    {phase === "open" ? (
                      <Link className="quiet-link" href={`/letters?country=${code}`}>
                        {countryName(code)}
                      </Link>
                    ) : (
                      <span>{countryName(code)}</span>
                    )}
                    <span className="text-champagne">{n.toLocaleString("en-US")}</span>
                  </li>
                ))}
                {unplaced > 0 && (
                  <li className="flex justify-between py-2 text-ash">
                    <span>Didn’t say</span>
                    <span>{unplaced.toLocaleString("en-US")}</span>
                  </li>
                )}
              </ul>
            </details>
          )}
        </div>
        <Globe countries={countries} className="mx-auto w-[min(112vw,44rem)] -mx-[6vw] lg:mx-0 lg:w-[min(60vw,56rem)]" />
      </div>
    </section>
  );
}
