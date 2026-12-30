// Browser tests for the Shabbos page: known dates, the prep list, and Settings moving to the
// top-right menu. Setup steps are at the top of auth.test.mjs.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { chromium } from "playwright";
import { BASE, startApp } from "./harness.mjs";

const EMAIL = "sam@example.test";
const PASSWORD = "first-password-123";
let app, db, browser, user;

before(async () => {
  app = await startApp();
  db = app.db;
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  await app?.stop();
});
beforeEach(async () => {
  await db.authRateBucket.deleteMany({});
  await db.assignment.deleteMany({});
  await db.goal.deleteMany({});
  await db.userPreferences.deleteMany({});
  await db.user.deleteMany({});
  user = await db.user.create({ data: { email: EMAIL, displayName: "Sam", passwordHash: await bcrypt.hash(PASSWORD, 12), onboardingComplete: true } });
});

async function signedIn(locationKey, timezoneId) {
  await db.userPreferences.create({ data: { userId: user.id, locationKey, nusach: "ashkenaz" } });
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, timezoneId });
  const page = await context.newPage();
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', EMAIL);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/planner/, { timeout: 15000 });
  return page;
}
const open = (page, part) => page.getByRole("group", { name: "Parts of the Shabbos page" }).getByRole("button", { name: part }).click();
const times = (page) => page.getByRole("region", { name: "Times" }).innerText();

test("shows this Shabbos, moves on after Havdalah, and clears the ticks but keeps the list", { timeout: 120000 }, async () => {
  const page = await signedIn("new-york", "America/New_York");
  const bottom = page.getByRole("navigation", { name: "Mobile navigation" });
  assert.equal(await bottom.getByText("Settings").count(), 0);
  await bottom.getByRole("link", { name: "Shabbos" }).click();
  await page.waitForURL(/\/shabbos/);

  await page.clock.setFixedTime(new Date("2026-12-22T22:00:00-05:00"));
  await page.reload();
  await page.getByText("Shabbos Vayechi").waitFor();
  const shown = await times(page);
  assert.match(shown, /4:16pm/);
  assert.match(shown, /5:17pm/);
  await page.getByText("Other Havdalah times").click();
  assert.match(await times(page), /42 min after sunset · yours\s+5:17pm[\s\S]*72 min after sunset\s+5:47pm/);
  await page.getByRole("link", { name: "Star your shul to see davening times here" }).waitFor();
  await open(page, "Parsha");
  await page.getByRole("link", { name: /^The whole parsha/ }).waitFor();
  await page.getByText(/^Melachim I 2:1–12, on Sefaria/).waitFor();
  assert.match(await page.getByRole("region", { name: "An aliyah a day" }).getByRole("link").getAttribute("href"), /sefaria\.org\/Genesis\./);
  await page.getByRole("link", { name: /^Parsha Summary/ }).click();
  await page.waitForURL(/\/shabbos\/parsha\/vayechi/);
  await page.getByRole("heading", { name: "Parsha Summary" }).waitFor();
  assert.equal(await page.getByRole("heading", { name: "Ask the table" }).isVisible(), false);
  await page.getByRole("link", { name: "Dvar Torah", exact: true }).click();
  await page.getByRole("heading", { name: "Ask the table" }).waitFor();
  assert.equal(await page.getByRole("heading", { name: "Parsha Summary" }).isVisible(), false);
  await page.getByRole("link", { name: "All weeks" }).click();
  await page.waitForURL(/\/shabbos\/parsha$/);
  await page.getByRole("link", { name: /^Bo / }).click();
  await page.waitForURL(/\/shabbos\/parsha\/bo$/);
  await page.goto(BASE + "/shabbos?show=parsha");
  await page.getByRole("link", { name: "Other weeks" }).waitFor();
  await open(page, /^To do/);
  await page.getByRole("checkbox", { name: "Cook and bake" }).check({ force: true });
  await page.getByLabel("Add something to do").fill("Buy flowers");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  const isSaved = async () => (await db.shabbosPlan.findFirst({ where: { userId: user.id } }))?.data.todo?.some(i => i.text === "Buy flowers");
  for (let i = 0; i < 40 && !(await isSaved()); i++) await page.waitForTimeout(250);
  assert.ok(await isSaved(), "the list is saved to the account");
  await page.reload();
  await page.getByText("Buy flowers").waitFor();
  assert.equal(await page.getByRole("checkbox", { name: "Cook and bake" }).isChecked(), true);

  await page.clock.setFixedTime(new Date("2026-12-26T19:00:00-05:00"));
  await page.reload();
  await page.getByText("Buy flowers").waitFor();
  assert.equal(await page.getByText("Shabbos Vayechi").count(), 0);
  assert.equal(await page.getByRole("checkbox", { name: "Cook and bake" }).isChecked(), false);

  await page.getByRole("button", { name: "User menu" }).click();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await page.waitForURL(/\/settings/);
});

test("Yom Tov is one day in Israel, with Jerusalem's earlier candle lighting", { timeout: 60000 }, async () => {
  const page = await signedIn("jerusalem", "Asia/Jerusalem");
  await page.clock.setFixedTime(new Date("2027-04-20T12:00:00+03:00"));
  await page.goto(BASE + "/shabbos");
  await page.getByRole("heading", { name: "Pesach", exact: true }).waitFor();
  const shown = await times(page);
  assert.match(shown, /6:31pm/);
  assert.match(shown, /Havdalah\s+Thursday/);
  assert.doesNotMatch(shown, /Light candles after/);
});
