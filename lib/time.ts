/**
 * The moment everything hangs on, in UTC. Letters stop and the capsule opens
 * together. The database keeps its own copy in db/migrations.
 */
export const OPENS_AT = Date.UTC(2027, 0, 1);

export type Phase = "collecting" | "open";

export const phaseAt = (ms: number): Phase => (ms < OPENS_AT ? "collecting" : "open");

export function split(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor(s / 3600) % 24,
    minutes: Math.floor(s / 60) % 60,
    seconds: s % 60,
  };
}

export const capsuleNo = (n: number) => `#${String(n).padStart(6, "0")}`;

export const longDate = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

export const monthOf = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", year: "numeric", month: "long" });
