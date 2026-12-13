import { expect, test } from "@playwright/test";
import { sound } from "./helpers";

// The server starts thirty seconds before 2027. Nobody touches the page.
test("at midnight UTC the front page opens by itself, and writing stops", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Write a letter to 2027." })).toBeVisible();
  expect((await request.get("/api/letters")).status()).toBe(423);
  await expect(page.getByRole("heading", { level: 1, name: "Last year, the internet left these words behind." })).toBeVisible({ timeout: 80_000 });
  await expect(page.getByRole("link", { name: "Write your letter" })).toHaveCount(0);
  await page.waitForTimeout(2500);
  await sound(page);
  expect((await request.post("/api/ticket")).status()).toBe(403);
  expect((await request.get("/api/letters")).status()).toBe(200);
  await page.getByRole("button", { name: "Break the seal" }).click();
  await expect(page.getByRole("dialog").getByRole("article")).toContainText("[Sample]", { timeout: 20_000 });
  await page.goto("/write");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("has been sealed");
});
