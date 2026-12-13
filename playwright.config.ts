import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

const chromium = process.env.CHROMIUM ?? (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);
// SITE=https://… runs the same tests against a live site.
const site = process.env.SITE;

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  use: { baseURL: site ?? "http://localhost:3310", launchOptions: { executablePath: chromium }, permissions: ["clipboard-read", "clipboard-write"] },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true } },
  ],
  webServer: site ? undefined : { command: "npm run build && npx next start -p 3310", port: 3310, reuseExistingServer: false, timeout: 180_000 },
});
