import { expect, test } from "@playwright/test";
import { sound } from "./helpers";

test("the museum", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Last year, the internet left these words behind." })).toBeVisible();
  await page.waitForTimeout(2500);
  await sound(page);

  // Break a seal, watch it unfold, then open a different one.
  await page.getByRole("button", { name: "Break the seal" }).click();
  const letter = page.getByRole("dialog").getByRole("article");
  await expect(letter).toBeVisible({ timeout: 20_000 });
  await expect(letter).toBeFocused();
  await expect(letter).toContainText("[Sample]");
  await page.waitForTimeout(1500);
  await sound(page);
  const words = await letter.textContent();
  await page.getByRole("button", { name: "Open another" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(letter).toBeVisible();
  expect(await letter.textContent()).not.toBe(words);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Break the seal" })).toBeFocused();

  await page.goto("/letters");
  await expect(page.getByRole("listitem").first()).toContainText("Ines, Portugal");
  await sound(page);
  await page.getByLabel("Country").selectOption("IN");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("from India");
  await expect(page.locator("main li")).toHaveCount(1);

  await page.locator("main li a").click();
  await expect(page.locator("article")).toContainText("Dear future,");
  await sound(page);
  const first = page.url();
  await page.getByRole("link", { name: "Open another" }).click();
  await expect.poll(() => page.url()).not.toBe(first);
  expect(await page.locator('meta[name="robots"]').first().getAttribute("content")).toContain("noindex");
  // No capsule number anywhere near an open letter.
  expect(await page.content()).not.toMatch(/#0000\d\d/);
});

test("reporting a letter", async ({ page }) => {
  await page.goto("/letters/random");
  await page.getByRole("button", { name: "Report" }).click();
  await page.getByLabel("It's an advert or spam").check();
  await sound(page);
  await page.getByRole("button", { name: "Send report" }).click();
  await expect(page.getByText("We’ll read it again.")).toBeVisible();
});
