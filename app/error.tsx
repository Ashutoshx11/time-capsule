"use client";

import { Button, Header } from "@/components/chrome";

export default function Failed({ retry }: { error: Error; retry: () => void }) {
  return (
    <>
      <Header />
      <main id="main" className="grid min-h-dvh place-items-center px-5 text-center">
        <div>
          <h1 className="font-fell text-[clamp(2.9rem,7vw,5.6rem)] leading-none">
            Something <em>went wrong.</em>
          </h1>
          <p className="mx-auto mt-6 max-w-md text-xl text-ivory/80">Your letters are safe: each one lives in its own link. Try this page again in a moment.</p>
          <Button className="mt-9" onClick={retry}>
            Try again
          </Button>
        </div>
      </main>
    </>
  );
}
