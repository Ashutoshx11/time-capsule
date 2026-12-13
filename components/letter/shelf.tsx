"use client";

import Link from "next/link";
import { useState } from "react";
import { Cta } from "@/components/chrome";
import { drop, useKept, type Kept } from "@/lib/kept";
import { linkFor } from "@/lib/site";
import { when } from "@/lib/time";
import { useRemaining } from "@/lib/use-clock";

export function Shelf() {
  const kept = useKept();
  if (!kept) return null;
  if (!kept.length) {
    return (
      <div className="mt-14">
        <p className="font-fell text-3xl italic">Nothing here yet.</p>
        <Cta href="/write" className="mt-8">
          Write your first
        </Cta>
      </div>
    );
  }
  return (
    <ul className="mt-14 max-w-4xl border-t border-ivory/12">
      {kept.map((k) => (
        <Row key={k.hash} letter={k} />
      ))}
    </ul>
  );
}

function Row({ letter: k }: { letter: Kept }) {
  const ready = useRemaining(k.opensAt) === 0;
  const [said, setSaid] = useState("");
  const [sure, setSure] = useState(false);
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 border-b border-ivory/12 py-7">
      <div className="min-w-0">
        <Link href={`/letter#${k.hash}`} className="font-fell text-[clamp(1.7rem,4vw,2.5rem)] leading-tight wrap-break-word transition-colors hover:text-champagne">
          {k.sent ? "To" : "From"} <em>{(k.sent ? k.to : k.from) || "someone"}</em>
        </Link>
        <p className="mt-1 text-ash">{ready ? <span className="text-champagne">{k.opened ? "Opened" : "Ready to open"}</span> : `Opens ${when(k.opensAt)}`}</p>
      </div>
      <div className="flex gap-6">
        {sure ? (
          <>
            <button type="button" className="quiet-link text-[#f0a58f]" onClick={() => drop(k.hash)}>
              Remove for good
            </button>
            <button type="button" className="quiet-link" onClick={() => setSure(false)}>
              Keep it
            </button>
          </>
        ) : (
          <>
            <button type="button" className="quiet-link" onClick={() => navigator.clipboard.writeText(linkFor(k.hash)).then(() => setSaid("Copied"), () => setSaid("Couldn’t copy"))}>
              <span aria-live="polite">{said || "Copy the link"}</span>
            </button>
            <button type="button" className="quiet-link text-ash" onClick={() => setSure(true)}>
              Remove
            </button>
          </>
        )}
      </div>
    </li>
  );
}
