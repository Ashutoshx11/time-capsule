import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

// Each phase gets its own server, database and clock. See scripts/preview.mts.
const phase = process.env.PHASE ?? "collecting";
const port = 3310;
const chromium = process.env.CHROMIUM ?? (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);

export default defineConfig({
  testDir: "e2e",
  testMatch: `${phase}.spec.ts`,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: { baseURL: `http://localhost:${port}`, launchOptions: { executablePath: chromium } },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    // The midnight page can only be crossed once.
    ...(phase === "midnight" ? [] : [{ name: "phone", use: { viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true } }]),
  ],
  webServer: { command: `npm run preview:${phase}`, port, env: { PORT: String(port) }, reuseExistingServer: false, timeout: 60_000 },
});
