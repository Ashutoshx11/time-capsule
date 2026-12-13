/** Public address without a trailing slash. Safe to use in the browser. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL}`) ||
  "http://localhost:3000"
).replace(/\/$/, "");
export const SITE_HOST = new URL(SITE_URL).host;

/** The letter sits after the #, a part of the address that browsers never send to a server. */
export const linkFor = (hash: string) => `${location.origin}/letter#${hash}`;
