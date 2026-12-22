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
  await page.getByRole("button", { name: "Add to calendar" }).click();
  await page.getByRole("button", { name: /Plan a goal/ }).click();
  await page.getByRole("dialog", { name: "Plan a goal" }).getByRole("button", { name: `Plan ${goal.title}` }).click();
  // "How many pages?" — keep the suggested amount.
  await page.getByRole("button", { name: "Plan", exact: true }).click();
}
const liveSessions = () => db.assignment.count({ where: { goalId: goal.id, deletedAt: null } });

test("a second session of a goal on the same day is saved, and saving keeps working", { timeout: 90000 }, async () => {
  const page = await phone();
  await planFromPhoneSheet(page);
  await planFromPhoneSheet(page);
  for (let i = 0; i < 20 && (await liveSessions()) < 2; i++) await page.waitForTimeout(500);

  assert.equal(await page.getByText("Changes could not be synced").count(), 0, "no sync error is shown");
  assert.equal(await liveSessions(), 2, "both sessions reached the server");

  const other = await phone();
  const seen = (await (await other.request.get(BASE + "/api/assignments")).json()).assignments.filter((a) => a.goalId === goal.id);
  assert.equal(seen.length, 2, "another device sees both sessions");
});
