import { expect, test } from "@playwright/test";
import { sound, write } from "./helpers";

test("front page, privacy and key pages", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/", "/privacy", "/my-letter", "/notify", "/write", "/keeper", "/letters", "/nowhere"]) {
    await page.goto(path);
    await page.waitForTimeout(path === "/write" ? 4500 : 1200);
    await sound(page);
  }
});

test("a letter can start on the front page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Write a letter to 2027." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Write your letter" }).first()).toHaveAttribute("href", "/write");
  await page.waitForTimeout(2600);
  await page.getByLabel("Dear future,").click();
  await page.keyboard.type("Started on the front page.");
  // Lower down, words light up as you scroll, so only the opening screen is checked here.
  await sound(page, "main > section:first-child");
  await page.getByRole("link", { name: "Seal it until 2027" }).click();
  // Straight to the last step, with the words still there.
  await expect(page.getByRole("button", { name: "Seal it" })).toBeVisible();
  await page.getByRole("button", { name: "Back to the letter" }).click();
  await expect(page.getByLabel("Dear future,")).toHaveValue("Started on the front page.");
  await page.goto("/");
  await expect(page.getByLabel("Dear future,")).toHaveValue("Started on the front page.");
});

test("write, seal, share, find and withdraw", async ({ page, request }) => {
  const words = `My grandmother's mango pickle. ${Date.now()}`;
  const before = (await (await request.get("/api/stats")).json()).total;
  const leaks: string[] = [];
  await write(page, words);

  // A refresh must not lose the letter.
  await page.reload();
  await expect(page.getByLabel("Dear future,")).toHaveValue(words);
  await page.waitForTimeout(1300);
  await page.getByRole("button", { name: "I’m done writing" }).click();

  // Consent is required.
  await page.getByRole("button", { name: "Seal it" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("tick the box");
  await page.getByRole("checkbox").check();
  await page.getByLabel(/Your country/).selectOption("IN");
  await page.waitForTimeout(900);
  await sound(page);

  // From here on, nothing the server sends back may contain the words.
  page.on("response", async (r) => {
    const body = await r.text().catch(() => "");
    if (body.includes("mango pickle")) leaks.push(r.url());
  });
  await page.getByRole("button", { name: "Seal it" }).click();
  await expect(page.getByText("Your words are now")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("See you on January 1, 2027.")).toBeVisible();
  await page.waitForTimeout(1800);
  await sound(page);

  const card = page.getByAltText(/Your share card/);
  await expect.poll(() => card.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(1080);
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Save the picture" }).click();
  expect((await download).suggestedFilename()).toMatch(/^time-capsule-\d{6}\.png$/);

  const post = await page.getByRole("link", { name: "Post on X" }).getAttribute("href");
  const share = new URL(new URL(post!).searchParams.get("url")!).pathname;
  const key = (await page.getByText(/^[0-9A-Z]{4}(-[0-9A-Z]{4}){7}$/).textContent())!;
  expect(post).not.toContain(key);
  expect((await (await request.get("/api/stats")).json()).total).toBeGreaterThan(before);

  const sharePage = await request.get(share);
  const html = await sharePage.text();
  expect(html).toContain("og:image");
  expect(html).not.toContain(key);
  expect(html).not.toContain("mango pickle");
  await page.goto(share);
  await expect(page.getByRole("heading", { name: /Somebody left a message/ })).toBeVisible();
  await page.waitForTimeout(2600);
  await sound(page);

  await page.goto("/my-letter");
  await page.getByLabel("Your private key").fill(key.toLowerCase());
  await page.getByRole("button", { name: "Find my letter" }).click();
  await page.getByRole("button", { name: "Withdraw this letter" }).click();
  await page.getByRole("button", { name: "Erase my letter" }).click();
  await expect(page.getByText("This letter has been withdrawn.")).toBeVisible();
  expect((await (await request.get("/api/my-letter", { failOnStatusCode: false })).text()) || "").not.toContain("mango");
  expect(leaks).toEqual([]);
});

test("a failed send keeps the letter, and trying again seals it once", async ({ page, request }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await write(page, "Only once, please.");
  await page.getByRole("checkbox").check();
  const before = (await (await request.get("/api/stats")).json()).total;
  // The server seals it, but the answer never makes it back.
  let lost = 0;
  await page.route("**/api/letters", async (route) => {
    if (lost++ < 3) {
      await route.fetch();
      await route.abort();
    } else await route.continue();
  });
  await page.getByRole("button", { name: "Seal it" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("safe on this device", { timeout: 30_000 });
  await page.getByRole("button", { name: "Seal it" }).click();
  await expect(page.getByText("Your words are now")).toBeVisible({ timeout: 30_000 });
  await expect.poll(async () => (await (await request.get("/api/stats")).json()).total, { timeout: 15_000 }).toBe(before + 1);
});

test("sealed letters can't be read", async ({ request }) => {
  for (const path of ["/api/letters", "/api/letters/random", "/api/letters/bbbbbbbbbbbbbb", "/api/card/letter/bbbbbbbbbbbbbb"]) {
    expect((await request.get(path)).status(), path).toBe(423);
  }
  expect(await (await request.get("/letters")).text()).toContain("still sealed");
});

test("the keyboard is enough", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/write");
  await page.waitForTimeout(4500);
  await page.getByLabel("Dear future,").focus();
  await page.keyboard.type("Typed without a mouse.");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(800);
  await page.getByRole("checkbox").focus();
  await page.keyboard.press("Space");
  await page.getByRole("button", { name: "Seal it" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Your words are now")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});

test("with reduced motion everything is visible, and matches what the server sent", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && m.text().includes("hydrat") && errors.push(m.text()));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const letter = page.getByLabel("Dear future,");
  await expect.poll(() => letter.evaluate((el) => Number(getComputedStyle(el.closest("[style*=opacity]") ?? el).opacity))).toBeGreaterThan(0.99);
  await page.goto("/write");
  await page.waitForTimeout(1500);
  expect(errors).toEqual([]);
});
