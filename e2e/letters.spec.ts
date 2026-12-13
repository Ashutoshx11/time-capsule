import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { seal } from "../lib/seal";

const YEAR = new Date().getFullYear() + 1;

/** Nothing may stick out sideways, and nothing may fail the WCAG AA checks. */
async function sound(page: Page, within = "html") {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page }).include(within).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target} ${n.any[0]?.message ?? ""}`).join(" | ")}`)).toEqual([]);
}
/** Fails the test on any script error, blocked request or broken file. */
function watch(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  return problems;
}

test("every page is sound", async ({ page }) => {
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/", "/write", "/mine", "/privacy", "/letter"]) {
    await page.goto(path);
    await page.waitForTimeout(path === "/write" ? 3800 : 1000);
    await sound(page);
  }
  expect(problems).toEqual([]);
  expect((await page.goto("/nowhere"))!.status()).toBe(404);
  await sound(page);
});

test("write on the front page, seal, send, and it arrives shut", async ({ page, browser, baseURL }) => {
  const problems = watch(page);
  const left: string[] = [];
  page.on("request", (r) => {
    if (/mango|Meera/.test(decodeURIComponent(r.url()) + (r.postData() ?? ""))) left.push(r.url());
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: `Write a letter to ${YEAR}.` })).toBeVisible();
  await page.waitForTimeout(2600);
  await page.getByLabel("Who is it for?").fill("Meera");
  await page.getByRole("textbox", { name: "Your letter", exact: true }).click();
  await page.keyboard.type("I planted the mango tree in March.");
  await sound(page, "main > section:first-child");
  await page.getByRole("link", { name: `Seal it until ${YEAR}` }).click();
  await expect(page.getByLabel("Who is it for?")).toHaveValue("Meera");
  await page.getByLabel("Your name").fill("Ash");
  await page.waitForTimeout(900);
  await sound(page);
  await page.getByRole("button", { name: "Seal it" }).click();

  await expect(page.getByRole("heading", { name: "It’s sealed. Now send it to Meera." })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(`It opens at midnight on January 1, ${YEAR}.`)).toBeVisible();
  await page.waitForTimeout(1500);
  await sound(page);
  const link = (await page.getByLabel("The link", { exact: true }).textContent())!;
  expect(link.startsWith(`${baseURL}/letter#`)).toBe(true);
  await page.getByRole("button", { name: "Copy the link" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link);
  const wa = new URL((await page.getByRole("link", { name: "WhatsApp" }).getAttribute("href"))!).searchParams.get("text")!;
  expect(wa.endsWith(` ${link}`)).toBe(true);
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Add to calendar" }).click();
  expect((await file).suggestedFilename()).toBe("letter.ics");
  // Nothing written may leave the browser, and the draft is gone.
  expect(left).toEqual([]);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain("mango");

  await page.goto("/mine");
  await expect(page.getByRole("listitem")).toContainText("To Meera");
  await page.getByRole("link", { name: "To Meera" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your letter to Meera is sealed.");
  expect(problems).toEqual([]);

  // Somebody else, on their own phone.
  const other = await (await browser.newContext()).newPage();
  const trouble = watch(other);
  await other.goto(link);
  await expect(other.getByRole("heading", { level: 1 })).toHaveText("Meera, you have a letter.");
  await expect(other.getByText("Ash sealed it until midnight")).toBeVisible();
  await expect(other.getByRole("button", { name: "Break the seal" })).toHaveCount(0);
  await other.waitForTimeout(2200);
  await sound(other);
  await other.getByRole("link", { name: "Write one to Ash" }).click();
  await expect(other.getByLabel("Who is it for?")).toHaveValue("Ash", { timeout: 10_000 });
  expect(trouble).toEqual([]);
});

test("a link that was cut short says so", async ({ page }) => {
  const hash = await seal({ message: "x", to: "a", from: "b", day: "2026-12-14" }, Date.now() + 1e9);
  await page.goto(`/letter#${hash.slice(0, -20)}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Part of this letter is missing.");
  await sound(page);
});

test("a clock set ahead doesn't open anything", async ({ page }) => {
  const hash = await seal({ message: "Not yet.", to: "Meera", from: "", day: "2026-12-14" }, new Date(YEAR, 0, 1).getTime());
  await page.clock.setFixedTime(new Date(YEAR, 5, 1));
  await page.goto(`/letter#${hash}`);
  await page.getByRole("button", { name: "Break the seal" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("isn’t out yet", { timeout: 45_000 });
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("a real letter opens by itself when its time comes", async ({ page }) => {
  const problems = watch(page);
  const hash = await seal({ message: "You waited for this.", to: "Meera", from: "Ash", day: "2026-12-14" }, Date.now() + 15_000);
  await page.goto(`/letter#${hash}`);
  await expect(page.getByRole("timer")).toBeVisible();
  const button = page.getByRole("button", { name: "Break the seal" });
  await expect(button).toBeVisible({ timeout: 25_000 });
  await page.waitForTimeout(4500);
  await button.click();
  const letter = page.getByRole("dialog").getByRole("article");
  await expect(letter).toBeVisible({ timeout: 45_000 });
  await expect(letter).toBeFocused();
  await expect(letter).toHaveText(/Dear Meera,\s*You waited for this\.\s*Ash/);
  await page.waitForTimeout(1500);
  await sound(page);
  await expect(page.getByText("Written by Ash on December 14, 2026")).toBeVisible();
  await expect(page.getByRole("link", { name: "Write back to Ash" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("at New Year the front page moves on to the next year", async ({ page }) => {
  await page.clock.install({ time: new Date(YEAR - 1, 11, 31, 23, 59, 50) });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: `Write a letter to ${YEAR}.` })).toBeVisible();
  await page.clock.runFor(15_000);
  await expect(page.getByRole("heading", { level: 1, name: `Write a letter to ${YEAR + 1}.` })).toBeVisible();
});

test("the keyboard is enough", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/write");
  await page.waitForTimeout(3800);
  await page.getByRole("textbox", { name: "Your letter", exact: true }).focus();
  await page.keyboard.type("Typed without a mouse.");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page.getByLabel("Your name").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("It’s sealed.", { timeout: 20_000 });
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});

test("a chat shows the right picture for a letter", async ({ request }) => {
  for (const [path, title] of [["/", `Write a letter to ${YEAR}`], ["/letter", "You have a letter"]]) {
    const html = await (await request.get(path)).text();
    expect(html).toContain(`property="og:title" content="${title}"`);
    const image = new URL(/property="og:image" content="([^"]+)"/.exec(html)![1]);
    const res = await request.get(image.pathname + image.search);
    expect(res.headers()["content-type"]).toContain("image/png");
  }
});
