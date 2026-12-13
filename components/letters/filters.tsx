"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

type Option = { key: string; label: string; n: number };
const field = "max-w-full cursor-pointer appearance-none border-b border-champagne/45 bg-transparent pb-1 text-champagne italic field-sizing-content hover:border-champagne";

export function Filters({ countries, categories, country, category }: { countries: Option[]; categories: Option[]; country: string; category: string }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const go = (next: { country: string; category: string }) => {
    const q = new URLSearchParams(Object.entries(next).filter(([, v]) => v));
    start(() => router.push(q.size ? `/letters?${q}` : "/letters"));
  };
  return (
    <div className="mt-10 flex flex-wrap items-baseline gap-x-3 gap-y-4 font-fell text-2xl" aria-busy={busy}>
      <span>Show me</span>
      <select aria-label="Kind of letter" className={field} value={category} onChange={(e) => go({ country, category: e.target.value })}>
        <option value="">everything</option>
        {categories.map((o) => (
          <option key={o.key} value={o.key}>
            {`${o.label.toLowerCase()} (${o.n})`}
          </option>
        ))}
      </select>
      <span>from</span>
      <select aria-label="Country" className={field} value={country} onChange={(e) => go({ country: e.target.value, category })}>
        <option value="">everywhere</option>
        {countries.map((o) => (
          <option key={o.key} value={o.key}>
            {`${o.label} (${o.n})`}
          </option>
        ))}
      </select>
      <Link href="/letters/random" prefetch={false} className="quiet-link text-xl text-ash sm:ml-6">
        or surprise me
      </Link>
    </div>
  );
}
