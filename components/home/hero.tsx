"use client";

import { useState } from "react";
import { Countdown } from "@/components/countdown";
import { Reveal } from "@/components/letter/reveal";
import { StaggerText } from "@/components/vengeance/stagger-text";
import { opensAt, today } from "@/lib/time";
import { useYear } from "@/lib/use-clock";
import { HeroLetter } from "./hero-letter";

const EXAMPLE =
  "This is how it looks when a letter opens.\n\nYours won’t come from a website. It will come from somebody who sat down, thought about you, and wrote it by themselves.\n\nGo on. Who would be happy to get one?";

export function Hero() {
  const year = useYear();
  const [example, setExample] = useState<string | null>(null);
  return (
    <section className="relative flex flex-col overflow-hidden px-5 pt-22 pb-12 sm:px-10 lg:h-[max(100svh,40rem)] lg:pt-[clamp(4.6rem,11svh,7rem)] lg:pb-0">
      <h1 className="relative z-10 text-center font-fell text-[clamp(3.2rem,16.6vw,9.5rem)] leading-[0.92] tracking-[-0.03em] lg:text-[min(10.7vw,20svh)] lg:whitespace-nowrap">
        <StaggerText>Write a letter</StaggerText> <br className="lg:hidden" />
        <StaggerText key={year} delay={0.3} className="text-champagne italic">
          {`to ${year}.`}
        </StaggerText>
      </h1>
      <div className="contents lg:pointer-events-none lg:absolute lg:inset-x-10 lg:bottom-10 lg:z-10 lg:flex lg:items-end lg:justify-between">
        <div className="relative z-10 mx-auto mt-6 max-w-[25rem] text-center text-[1.15rem] leading-snug text-balance text-ivory/90 sm:text-[1.3rem] lg:mx-0 lg:mt-0 lg:max-w-[min(23vw,27rem)] lg:text-left lg:text-[clamp(1.15rem,1.6vw,1.9rem)] lg:text-wrap">
          <p>Seal it and send it to someone you love. It opens at midnight on January 1. Nobody can read it sooner, not even you.</p>
          <button type="button" onClick={() => setExample(today())} className="quiet-link pointer-events-auto mt-4 text-[1.05rem] text-ash">
            See one open
          </button>
        </div>
        <div className="order-last mt-12 flex flex-col items-center lg:order-none lg:mt-0 lg:items-start">
          <Countdown to={opensAt(year)} label="Opens in" digits="text-[clamp(2.4rem,11vw,3.4rem)] lg:text-[clamp(2rem,3.5vw,4.6rem)]" />
        </div>
      </div>
      <HeroLetter className="mx-auto mt-[min(50vw,16rem)] w-[min(88vw,27rem)] lg:absolute lg:bottom-[-3.5svh] lg:left-1/2 lg:mt-0 lg:w-[min(40vw,62svh)] lg:-translate-x-1/2" />
      {example && <Reveal letter={{ message: EXAMPLE, to: "you", from: "", day: example }} onClose={() => setExample(null)} />}
    </section>
  );
}
