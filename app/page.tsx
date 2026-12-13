import { Footer, Header } from "@/components/chrome";
import { Hero } from "@/components/home/hero";
import { HowItGoes } from "@/components/home/how-it-goes";
import { Closing, Promises, Prompts, Why } from "@/components/home/sections";

export default function Page() {
  return (
    <>
      <Header />
      <main id="main">
        <Hero />
        <Why />
        <HowItGoes />
        <Prompts />
        <Promises />
        <Closing />
      </main>
      <Footer />
    </>
  );
}
