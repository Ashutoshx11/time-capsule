import { Footer, Header } from "./chrome";

/** Plain inner page: one headline, then whatever comes next. */
export function Page({ title, lead, children }: { title: React.ReactNode; lead?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <>
      <Header />
      <main id="main" className="min-h-[86vh] px-5 pt-32 pb-20 sm:px-10 sm:pt-44">
        <h1 className="max-w-[16ch] font-fell text-[clamp(2.9rem,7.4vw,6.4rem)] leading-[0.97] tracking-[-0.02em]">{title}</h1>
        {lead && <p className="mt-7 max-w-[34rem] text-[1.2rem] leading-relaxed text-ivory/80 sm:text-xl">{lead}</p>}
        {children}
      </main>
      <Footer />
    </>
  );
}
