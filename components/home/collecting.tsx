import { Countdown } from "@/components/live/countdown";
import { Tally } from "@/components/live/tally";
import { StaggerText } from "@/components/vengeance/stagger-text";
import { Footer, Header } from "@/components/chrome";
import { December } from "./december";
import { HeroLetter } from "./hero-letter";
import { Closing, Promises, Prompts, Why } from "./sections";
import { World } from "./world";

export function Collecting({ mail }: { mail: boolean }) {
  return (
    <>
      <Header />
      <main id="main">
        <section className="relative flex flex-col overflow-hidden px-5 pt-22 pb-12 sm:px-10 lg:h-[max(100svh,40rem)] lg:pt-[clamp(4.6rem,11svh,7rem)] lg:pb-0">
          <h1 className="relative z-10 text-center font-fell text-[clamp(3.2rem,16.6vw,9.5rem)] leading-[0.92] tracking-[-0.03em] lg:text-[min(10.7vw,20svh)] lg:whitespace-nowrap">
            <StaggerText>Write a letter</StaggerText>{" "}
            <br className="lg:hidden" />
            <StaggerText delay={0.3} className="text-champagne italic">
              to 2027.
            </StaggerText>
          </h1>
          <div className="contents lg:absolute lg:pointer-events-none lg:inset-x-10 lg:bottom-10 lg:z-10 lg:flex lg:items-end lg:justify-between">
            <p className="relative z-10 mx-auto mt-6 max-w-[25rem] text-center text-[1.15rem] leading-snug text-balance text-ivory/90 sm:text-[1.3rem] lg:mx-0 lg:mt-0 lg:max-w-[min(22vw,26rem)] lg:text-left lg:text-[clamp(1.15rem,1.65vw,2rem)] lg:text-wrap">
              It’s anonymous. We seal it until January 1, then everyone’s letters open together, for the whole world to read.
            </p>
            <div className="order-last mt-12 flex flex-col items-center gap-6 lg:order-none lg:mt-0 lg:items-start">
              <Countdown label="Opens in" digits="text-[clamp(2.4rem,11vw,3.4rem)] lg:text-[clamp(2rem,3.5vw,4.6rem)]" />
              <Tally of="letters" label={["letter sealed so far", "letters sealed so far"]} inline />
            </div>
          </div>
          <HeroLetter className="mx-auto mt-[min(50vw,16rem)] w-[min(88vw,27rem)] lg:absolute lg:bottom-[-3.5svh] lg:left-1/2 lg:mt-0 lg:w-[min(40vw,62svh)] lg:-translate-x-1/2" />
        </section>
        <Why />
        <December />
        <World />
        <Prompts />
        <Promises />
        <Closing mail={mail} />
      </main>
      <Footer />
    </>
  );
}
