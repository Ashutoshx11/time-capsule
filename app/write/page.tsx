import type { Metadata } from "next";
import { Suspense } from "react";
import { Closed } from "@/components/closed";
import { LiveProvider } from "@/components/live/live";
import { Room } from "@/components/write/room";
import { PROMPTS } from "@/lib/letter";
import { env } from "@/lib/server/env";
import { home } from "@/lib/server/home";

export const metadata: Metadata = {
  title: "Write to the future",
  description: "Imagine it’s January 1, 2027. What would you want to read?",
  alternates: { canonical: "/write" },
};

export default function Page({ searchParams }: PageProps<"/write">) {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Write searchParams={searchParams} />
    </Suspense>
  );
}

async function Write({ searchParams }: Pick<PageProps<"/write">, "searchParams">) {
  const { prompt, sign } = await searchParams;
  const n = Number(prompt);
  const { phase, stats } = await home();
  if (phase !== "collecting") return <Closed />;
  return (
    <LiveProvider initial={stats} phase={phase}>
      <Room prompt={n >= 1 && n <= PROMPTS.length ? Math.floor(n) : 0} ready={sign === "1"} emailOn={env.mail !== null} turnstileKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || null} />
    </LiveProvider>
  );
}
