import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: { alias: { "@": here("."), "server-only": here("tests/empty.ts"), "next/cache": here("tests/next-cache.ts") } },
  test: { include: ["tests/*.test.ts"], globalSetup: "tests/global.ts", setupFiles: "tests/setup.ts", fileParallelism: false, testTimeout: 60_000 },
});
