/** Letters open at the first midnight of the year, where the writer is. */
export const opensAt = (year: number) => new Date(year, 0, 1).getTime();
export const comingYear = () => new Date().getFullYear() + 1;

/** The year the pages were built for. The browser corrects it if the site is older than that. */
export const BUILT_YEAR = Number(process.env.BUILT_YEAR);

export function split(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60 };
}

const long = { year: "numeric", month: "long", day: "numeric" } as const;
export const longDate = (ms: number) => new Date(ms).toLocaleDateString("en-US", long);
/** A day written as YYYY-MM-DD, with no time zone to shift it. */
export const longDay = (day: string) => {
  const d = new Date(`${day}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { ...long, timeZone: "UTC" });
};
export function today() {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
}

/** When a letter opens, in the reader's own time. */
export function when(ms: number) {
  const d = new Date(ms);
  if (d.getHours() === 0 && d.getMinutes() === 0) return `at midnight on ${longDate(ms)}`;
  return `on ${longDate(ms)} at ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}, your time`;
}
