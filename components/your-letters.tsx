"use client";

import Link from "next/link";
import { useKept } from "@/lib/kept";

/** Says so when a letter kept in this browser is ready to open. */
export function YourLetters() {
  const kept = useKept();
  // eslint-disable-next-line react-hooks/purity -- only runs in the browser, after the page is live
  const ready = kept?.some((k) => !k.opened && k.opensAt <= Date.now()) ?? false;
  return (
    <Link href="/mine" className={`quiet-link shrink-0 text-[0.95rem] ${ready ? "text-champagne" : "text-ash"}`}>
      {ready ? "A letter is open" : "Your letters"}
    </Link>
  );
}
