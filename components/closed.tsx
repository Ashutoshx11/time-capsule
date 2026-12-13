import { Cta, Header } from "./chrome";

/** For anyone who arrives to write after the capsule has opened. */
export function Closed() {
  return (
    <>
      <Header />
      <main id="main" className="grid min-h-dvh place-items-center px-5 py-28 text-center">
        <div>
          <h1 className="mx-auto max-w-[14ch] font-fell text-[clamp(2.9rem,8vw,6rem)] leading-[0.98] tracking-[-0.02em]">
            The last letter <em>has been sealed.</em>
          </h1>
          <p className="mx-auto mt-7 max-w-md text-xl leading-relaxed text-ivory/80">
            The capsule opened on January 1, 2027. It isn’t taking new letters, but you can read what people left.
          </p>
          <Cta href="/" className="mt-10">
            Read the letters
          </Cta>
        </div>
      </main>
    </>
  );
}
