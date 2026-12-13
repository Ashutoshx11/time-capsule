import "server-only";
import { phaseAt } from "../time";

/**
 * The server's clock. CAPSULE_TEST_CLOCK moves it for local previews of
 * opening day. A production build ignores it completely.
 */
const started = Date.now();
let testOffset: number | null = null;

export function now(): number {
  if (process.env.NODE_ENV === "production") return Date.now();
  if (testOffset !== null) return Date.now() + testOffset;
  const fake = process.env.CAPSULE_TEST_CLOCK;
  return fake ? Date.parse(fake) + (Date.now() - started) : Date.now();
}

export function setTestClock(iso: string | null) {
  if (process.env.NODE_ENV !== "test") throw new Error("setTestClock is only for tests");
  testOffset = iso === null ? null : Date.parse(iso) - Date.now();
}

export const phase = () => phaseAt(now());
