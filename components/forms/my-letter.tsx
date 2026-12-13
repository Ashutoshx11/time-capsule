"use client";

import { useState } from "react";
import { Button } from "@/components/chrome";
import { Reveal } from "@/components/letters/reveal";
import { capsuleNo, longDate } from "@/lib/time";
import { call } from "./post";

type Found = { number: number; sealedOn: string; status: "pending" | "approved" | "rejected" | "withdrawn"; slug: string | null };

export function MyLetter() {
  const [key, setKey] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  const [open, setOpen] = useState(false);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-12 max-w-2xl">
      {!found && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => setFound(await call<Found>("/api/my-letter", "POST", { key })));
          }}
        >
          <label htmlFor="key" className="text-lg">
            Your private key
          </label>
          <textarea
            id="key"
            rows={2}
            required
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="characters"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }}
            placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
            className="mt-3 block w-full resize-none border-b border-ivory/35 bg-transparent py-2 font-mono text-lg leading-relaxed text-champagne placeholder:text-smoke focus:border-champagne"
          />
          <Button type="submit" disabled={busy} className="mt-7">
            Find my letter
          </Button>
        </form>
      )}

      <div aria-live="polite">
        {found && (
          <>
            <p className="font-mono text-2xl text-champagne">{capsuleNo(found.number)}</p>
            <p className="mt-4 font-fell text-[1.9rem] leading-snug">
              {found.status === "withdrawn" ? "This letter has been withdrawn. Its words are gone." : `Sealed on ${longDate(found.sealedOn)}.`}
            </p>
            {found.status !== "withdrawn" && (
              <p className="mt-3 text-[1.15rem] leading-relaxed text-ivory/80">
                {found.status === "rejected"
                  ? "It didn’t pass review, so it won’t be published."
                  : found.slug
                    ? "It’s open for anyone to read."
                    : found.status === "approved"
                      ? "It passed review, and opens on January 1, 2027."
                      : "It’s waiting for review. If it passes, it opens on January 1, 2027, or as soon as we’ve read it."}
              </p>
            )}
            {found.slug && (
              <>
                <Button onClick={() => setOpen(true)} className="mt-7">
                  Open your letter
                </Button>
                {open && <Reveal slug={found.slug} onClose={() => setOpen(false)} />}
              </>
            )}
            {found.status !== "withdrawn" && (
              <div className="mt-12 border-t border-ivory/12 pt-8">
                {!sure ? (
                  <button type="button" className="quiet-link text-lg text-ash" onClick={() => setSure(true)}>
                    Withdraw this letter
                  </button>
                ) : (
                  <>
                    <p className="max-w-lg text-[1.15rem] leading-relaxed">
                      Your words, name, country and category will be erased. Nobody can bring them back, and that includes us.
                    </p>
                    <div className="mt-6 flex flex-wrap items-center gap-7">
                      <Button
                        disabled={busy}
                        onClick={() =>
                          run(async () => {
                            await call("/api/my-letter", "DELETE", { key });
                            setFound({ ...found, status: "withdrawn", slug: null });
                          })
                        }
                      >
                        Erase my letter
                      </Button>
                      <button type="button" className="quiet-link text-lg" onClick={() => setSure(false)}>
                        Keep it
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
      <p role="alert" className="mt-6 text-lg text-[#f0a58f] empty:hidden">
        {error}
      </p>
    </div>
  );
}
