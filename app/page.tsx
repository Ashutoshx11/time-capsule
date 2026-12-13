import { Collecting } from "@/components/home/collecting";
import { Opened } from "@/components/home/opened";
import { LiveProvider } from "@/components/live/live";
import { env } from "@/lib/server/env";
import { home } from "@/lib/server/home";

export default async function Page() {
  const { phase, stats } = await home();
  return (
    <LiveProvider key={phase} initial={stats} phase={phase}>
      {phase === "collecting" ? <Collecting mail={env.mail !== null} /> : <Opened />}
    </LiveProvider>
  );
}
