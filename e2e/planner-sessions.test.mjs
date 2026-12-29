// Browser tests for saving planner sessions, run against the real app and a throwaway MySQL
// database. Setup steps are at the top of auth.test.mjs.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { chromium } from "playwright";
import { BASE, startApp } from "./harness.mjs";

const EMAIL = "sam@example.test";
const PASSWORD = "first-password-123";
let app, db, browser, user, goal;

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
  await db.userPreferences.create({ data: { userId: user.id } });
  goal = await db.goal.create({ data: { userId: user.id, title: "Read Mishnah", cadence: "weekly", measure: "numeric", target: 10, targetUnit: "pages", status: "ongoing" } });
});

async function phone() {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, timezoneId: "UTC" });
  const page = await context.newPage();
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', EMAIL);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/planner/, { timeout: 15000 });
  await page.waitForLoadState("networkidle");
  return page;
}
async function planFromPhoneSheet(page) {
  await page.getByRole("button", { name: "Add something" }).click();
  await page.getByRole("button", { name: /One of my goals/ }).click();
  await page.getByRole("dialog", { name: "One of my goals" }).getByRole("button", { name: `Plan ${goal.title}` }).click();
  // "How many pages?" — keep the suggested amount.
  await page.getByRole("button", { name: "Plan", exact: true }).click();
}
const liveSessions = () => db.assignment.count({ where: { goalId: goal.id, deletedAt: null } });

test("a second session of a goal on the same day is saved, and saving keeps working", { timeout: 90000 }, async () => {
  const page = await phone();
  await planFromPhoneSheet(page);
  await planFromPhoneSheet(page);
  for (let i = 0; i < 20 && (await liveSessions()) < 2; i++) await page.waitForTimeout(500);

  assert.equal(await page.getByText("Not synced yet").count(), 0, "no sync error is shown");
  assert.equal(await liveSessions(), 2, "both sessions reached the server");

  const other = await phone();
  const seen = (await (await other.request.get(BASE + "/api/assignments")).json()).assignments.filter((a) => a.goalId === goal.id);
  assert.equal(seen.length, 2, "another device sees both sessions");

  // Two on one day used to pause syncing after a reload.
  await page.reload();
  await page.waitForLoadState("networkidle");
  assert.equal(await page.getByText("Not synced yet").count(), 0, "still syncing after a reload");
  await planFromPhoneSheet(page);
  for (let i = 0; i < 20 && (await liveSessions()) < 3; i++) await page.waitForTimeout(500);
  assert.equal(await liveSessions(), 3, "the next change is saved too");
});

test("on a phone the date stays at the top while scrolling, and + can start a new goal", { timeout: 60000 }, async () => {
  const page = await phone();
  await page.goto(BASE + "/planner?view=week");
  await page.getByRole("button", { name: "Add something" }).waitFor();
  await page.evaluate(() => window.scrollTo(0, 700));
  const tops = await page.evaluate(() => ["[data-page-bar]", 'nav[aria-label="Main navigation"]'].map(q => Math.round(document.querySelector(q).getBoundingClientRect().bottom)));
  assert.ok(tops[0] > 40 && tops[0] < 90, `the date bar is held at the top (${tops[0]})`);
  assert.ok(tops[1] <= 0, `the logo has scrolled away (${tops[1]})`);
  await page.getByRole("button", { name: "Add something" }).click();
  await page.getByRole("button", { name: /^New goal/ }).click();
  await page.waitForURL(/\/goals/);
  await page.getByRole("heading", { name: "New goal" }).waitFor();
});

test("a day on a phone fills the screen, and goals and notes open over it", { timeout: 60000 }, async () => {
  const page = await phone();
  await page.goto(BASE + "/planner?view=day");
  await page.waitForLoadState("networkidle");
  const box = await page.locator("[data-day-timeline]").boundingBox();
  assert.ok(box.y < 320 && box.height > 400, `the timeline is the page (${box.y}, ${box.height})`);
  await page.getByRole("button", { name: /^Goals, / }).click();
  const goals = page.getByRole("dialog", { name: "Today’s goals" });
  await goals.getByRole("button", { name: "+ Add one-off task" }).click();
  await goals.getByPlaceholder("Quick task for today…").fill("Buy candles");
  await page.keyboard.press("Enter");
  await goals.getByText("Buy candles").first().waitFor();
  await goals.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Notes", exact: true }).click();
  await page.getByLabel("Daily notes").fill("Call the caterer");
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Notes, something written" }).click();
  await page.getByRole("button", { name: "All notes" }).click();
  await page.getByRole("dialog", { name: "All notes" }).getByRole("button", { name: /Call the caterer/ }).click();
  assert.equal(await page.getByLabel("Daily notes").inputValue(), "Call the caterer");
});
