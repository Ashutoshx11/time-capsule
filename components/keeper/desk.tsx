"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Header } from "@/components/chrome";
import { call } from "@/components/forms/post";
import { CATEGORIES, countryName, REPORT_REASONS } from "@/lib/letter";
import type { Desk as DeskData, Tab } from "@/lib/server/keeper";
import { capsuleNo } from "@/lib/time";
import { cn } from "@/lib/utils";

const TABS: [Tab, string][] = [
  ["waiting", "Waiting"],
  ["reported", "Reported"],
  ["approved", "Approved"],
  ["rejected", "Rejected"],
];
const FLAGS: Record<string, string> = {
  distress: "May be in distress",
  language: "Strong language",
  contact: "Contact details",
  link: "Link",
  spam: "Repeated text",
};

/** Plain on purpose. Someone may read thousands of letters here. */
export function Desk() {
  const [tab, setTab] = useState<Tab>("waiting");
  const [data, setData] = useState<DeskData | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [after, setAfter] = useState(0);

  const load = useCallback(async () => {
    const res = await fetch(`/api/keeper/letters?tab=${tab}&after=${after}`).catch(() => null);
    if (res?.status === 401) return setSignedOut(true);
    if (!res?.ok) return setError("Couldn’t load the letters. Try again.");
    setSignedOut(false);
    setError("");
    setData(await res.json());
  }, [tab, after]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches, then stores the answer
    void load();
  }, [load]);

  const decide = async (ids: string[], status: "approved" | "rejected" | "pending") => {
    setBusy(true);
    try {
      await call("/api/keeper/letters", "POST", { ids, status });
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (signedOut) {
    return (
      <>
        <Header />
        <main id="main" className="grid min-h-dvh place-items-center px-5">
          <form
            className="w-full max-w-sm"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await call("/api/keeper/session", "POST", { password: new FormData(e.currentTarget).get("password") });
                await load();
              } catch (err) {
                setError((err as Error).message);
              }
            }}
          >
            <h1 className="font-fell text-5xl italic">Keeper’s desk</h1>
            <label className="mt-8 block text-lg">
              Password
              <input name="password" type="password" autoComplete="current-password" required className="mt-2 block min-h-12 w-full border-b border-ivory/35 bg-transparent font-mono focus:border-champagne" />
            </label>
            <p role="alert" className="mt-3 text-[#f0a58f] empty:hidden">
              {error}
            </p>
            <Button type="submit" className="mt-7">
              Sign in
            </Button>
          </form>
        </main>
      </>
    );
  }

  const plain = data?.letters.filter((l) => !l.flags.length && !l.reports.length) ?? [];
  return (
    <>
      <Header>
        <button type="button" className="quiet-link text-ash" onClick={() => call("/api/keeper/session", "DELETE").then(() => setSignedOut(true))}>
          Sign out
        </button>
      </Header>
      <main id="main" className="mx-auto min-h-dvh max-w-4xl px-5 pt-28 pb-32">
        <h1 className="font-fell text-5xl">Keeper’s desk</h1>
        <p className="mt-3 max-w-xl text-ash">These are private letters. Read them only to decide whether they’re safe to publish. Everything you open is logged.</p>
        <div role="tablist" className="mt-9 flex flex-wrap gap-x-8 gap-y-2 border-b border-ivory/15">
          {TABS.map(([key, name]) => (
            <button
              key={key}
              role="tab"
              type="button"
              aria-selected={tab === key}
              onClick={() => {
                setData(null);
                setAfter(0);
                setTab(key);
              }}
              className={cn("-mb-px border-b-2 pb-3 text-lg", tab === key ? "border-amber" : "border-transparent text-ash hover:text-ivory")}
            >
              {name} <span className="font-mono text-sm text-champagne">{data?.counts[key].toLocaleString("en-US")}</span>
            </button>
          ))}
        </div>
        <p role="alert" className="mt-5 text-[#f0a58f] empty:hidden">
          {error}
        </p>
        {data?.letters.length === 0 && <p className="mt-16 font-fell text-3xl italic">Nothing here.</p>}
        <ul>
          {data?.letters.map((l) => (
            <li key={l.id} className="border-b border-ivory/12 py-9">
              <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-ash">
                <span className="font-mono text-champagne">{capsuleNo(l.number)}</span>
                <span>{[l.name ?? "No name", l.country && countryName(l.country), l.category && CATEGORIES[l.category as keyof typeof CATEGORIES]].filter(Boolean).join(", ")}</span>
                {l.flags.map((f) => (
                  <strong key={f} className="font-normal text-[#f0a58f]">
                    {FLAGS[f] ?? f}
                  </strong>
                ))}
              </div>
              <p dir="auto" className="mt-4 text-[1.15rem] leading-relaxed whitespace-pre-line wrap-break-word">
                {l.message}
              </p>
              {l.reports.map((r, i) => (
                <p key={i} className="mt-3 border-l-2 border-amber pl-4 text-ivory/80">
                  {REPORT_REASONS[r.reason as keyof typeof REPORT_REASONS]}
                  {r.detail && `: “${r.detail}”`}
                </p>
              ))}
              <div className="mt-6 flex gap-7 text-lg">
                {(l.status !== "approved" || l.reports.length > 0) && (
                  <button type="button" disabled={busy} className="quiet-link" onClick={() => decide([l.id], "approved")}>
                    {l.reports.length ? "Keep it published" : "Approve"}
                  </button>
                )}
                {l.status !== "rejected" && (
                  <button type="button" disabled={busy} className="quiet-link text-[#f0a58f]" onClick={() => decide([l.id], "rejected")}>
                    Reject
                  </button>
                )}
                {l.status !== "pending" && (
                  <button type="button" disabled={busy} className="quiet-link text-ash" onClick={() => decide([l.id], "pending")}>
                    Send back to the queue
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
        {data && data.letters.length > 0 && (
          <div className="mt-10 flex flex-wrap items-center gap-8">
            {tab === "waiting" && plain.length > 1 && (
              <Button disabled={busy} onClick={() => decide(plain.map((l) => l.id), "approved")}>
                Approve the {plain.length} without flags
              </Button>
            )}
            {after > 0 && (
              <button type="button" className="quiet-link text-lg" onClick={() => setAfter(after - 20)}>
                Previous
              </button>
            )}
            {after + 20 < data.counts[tab] && (
              <button type="button" className="quiet-link text-lg" onClick={() => setAfter(after + 20)}>
                Next
              </button>
            )}
          </div>
        )}
      </main>
    </>
  );
}
