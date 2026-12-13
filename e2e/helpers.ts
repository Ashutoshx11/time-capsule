import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** Nothing may stick out sideways, and nothing may fail the WCAG AA checks. */
export async function sound(page: Page, within = "html") {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page }).include(within).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).exclude("nextjs-portal").analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target} ${n.any[0]?.message ?? ""}`).join(" | ")}`)).toEqual([]);
}

export async function write(page: Page, words: string) {
  await page.goto("/write");
  const box = page.getByLabel("Dear future,");
  await box.waitFor();
  await page.waitForTimeout(1300);
  await box.fill(words);
  await page.getByRole("button", { name: "I’m done writing" }).click();
  await page.getByRole("button", { name: "Seal it" }).waitFor();
}
