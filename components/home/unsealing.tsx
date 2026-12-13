"use client";

import { useState } from "react";
import { Button } from "@/components/chrome";
import { Reveal } from "@/components/letters/reveal";
import { HeroEnvelope } from "./hero-envelope";

/** A sealed envelope with somebody's real letter inside. */
export function Unsealing() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col items-center">
      {/* The button below does the same for keyboards and screen readers. */}
      <div aria-hidden onClick={() => setOpen(true)} className="w-[min(82vw,46dvh,34rem)] cursor-pointer">
        <HeroEnvelope src="/art/envelope-sealed.webp" alt="" />
      </div>
      <Button onClick={() => setOpen(true)} className="relative mt-12">
        Break the seal
      </Button>
      {open && <Reveal onClose={() => setOpen(false)} />}
    </div>
  );
}
