import "server-only";

const production = process.env.NODE_ENV === "production";

function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set. Run "npm run setup" locally, or see docs/DEPLOY.md.`);
  return v;
}

export const env = {
  production,
  get databaseUrl() {
    return need("DATABASE_URL");
  },
  /** Signs tickets, tokens and sessions, and hashes IP addresses. */
  get secret() {
    const s = need("CAPSULE_SECRET");
    if (s.length < 32) throw new Error("CAPSULE_SECRET must be at least 32 characters.");
    return s;
  },
  get letterKeys() {
    return need("LETTER_KEYS");
  },
  get emailKeys() {
    return need("EMAIL_KEYS");
  },
  get siteUrl() {
    const url =
      process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
      "http://localhost:3000";
    return url.replace(/\/$/, "");
  },
  get mail(): "resend" | "file" | null {
    if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM) return "resend";
    return production ? null : "file";
  },
  get turnstileSecret() {
    return process.env.TURNSTILE_SECRET_KEY || null;
  },
  get keeperPassword() {
    const p = process.env.KEEPER_PASSWORD;
    return p && p.length >= 16 ? p : null;
  },
  get contact() {
    return process.env.CONTACT_EMAIL || null;
  },
};
