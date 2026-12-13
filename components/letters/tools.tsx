"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/chrome";
import { call } from "@/components/forms/post";
import { REPORT_REASONS } from "@/lib/letter";
import { SITE_URL } from "@/lib/site";

const TEXT = "Someone left this for us in 2026.";

export function Tools({ slug }: { slug: string }) {
  const url = `${SITE_URL}/letters/${slug}`;
  const dialog = useRef<HTMLDialogElement>(null);
  const [said, setSaid] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");

  return (
    <div>
      <div className="flex flex-wrap gap-x-7 gap-y-3">
        <button
          type="button"
          className="quiet-link"
          onClick={async () => {
            try {
              if (typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches) return await navigator.share({ text: TEXT, url });
              await navigator.clipboard.writeText(url);
              setSaid("Link copied.");
            } catch (e) {
              if (!(e instanceof DOMException && e.name === "AbortError")) setSaid("Couldn’t copy the link. You can copy it from the address bar.");
            }
          }}
        >
          Share this letter
        </button>
        <a className="quiet-link" target="_blank" rel="noreferrer" href={`https://x.com/intent/post?text=${encodeURIComponent(TEXT)}&url=${encodeURIComponent(url)}`}>
          Post on X
        </a>
        <a className="quiet-link" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${TEXT} ${url}`)}`}>
          WhatsApp
        </a>
        <button type="button" className="quiet-link text-ash" onClick={() => dialog.current?.showModal()}>
          Report
        </button>
      </div>
      <p role="status" className="mt-3 min-h-6 text-ash">
        {said}
      </p>

      <dialog
        ref={dialog}
        aria-labelledby="report-title"
        className="m-auto w-[min(92vw,32rem)] bg-dusk p-7 text-ivory backdrop:bg-black/75 sm:p-10"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        {state === "done" ? (
          <>
            <h2 id="report-title" className="font-fell text-3xl italic">
              Thank you.
            </h2>
            <p className="mt-3 text-lg text-ivory/80">We’ll read it again.</p>
            <Button className="mt-8" onClick={() => dialog.current?.close()}>
              Close
            </Button>
          </>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              setState("busy");
              setError("");
              try {
                await call("/api/reports", "POST", { slug, reason: form.get("reason"), detail: form.get("detail") });
                setState("done");
              } catch (err) {
                setError((err as Error).message);
                setState("idle");
              }
            }}
          >
            <h2 id="report-title" className="font-fell text-3xl italic">
              What’s wrong with this letter?
            </h2>
            <fieldset className="mt-6 space-y-1">
              <legend className="sr-only">Reason</legend>
              {Object.entries(REPORT_REASONS).map(([k, v]) => (
                <label key={k} className="flex min-h-10 cursor-pointer items-center gap-3 text-lg">
                  <input type="radio" name="reason" value={k} required className="size-4 accent-amber" />
                  {v}
                </label>
              ))}
            </fieldset>
            <label className="mt-5 block text-lg">
              Anything else? <span className="text-ash">Optional.</span>
              <textarea name="detail" maxLength={500} rows={3} className="mt-2 block w-full resize-none border border-ivory/25 bg-transparent p-3 text-base focus:border-champagne" />
            </label>
            <p role="alert" className="mt-4 text-[#f0a58f] empty:hidden">
              {error}
            </p>
            <div className="mt-7 flex items-center gap-7">
              <Button type="submit" disabled={state === "busy"}>
                Send report
              </Button>
              <button type="button" className="quiet-link text-lg" onClick={() => dialog.current?.close()}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
