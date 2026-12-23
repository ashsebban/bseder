// Browser test: unconfirmed mikvahs are hidden from everyone but admins.
// Setup steps are at the top of auth.test.mjs.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { chromium } from "playwright";
import { BASE, startApp } from "./harness.mjs";

const PASSWORD = "first-password-123";
let app, db, browser;
before(async () => { app = await startApp(); db = app.db; browser = await chromium.launch(); });
after(async () => { await browser?.close(); await app?.stop(); });
beforeEach(async () => {
  await db.authRateBucket.deleteMany({});
  await db.assignment.deleteMany({});
  await db.goal.deleteMany({});
  await db.userPreferences.deleteMany({});
  await db.user.deleteMany({});
});
async function signedIn(isAdmin) {
  const email = "sam@example.test";
  await db.user.create({ data: { email, displayName: "Sam", isAdmin, passwordHash: await bcrypt.hash(PASSWORD, 12), onboardingComplete: true } });
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, timezoneId: "UTC" })).newPage();
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/planner/, { timeout: 15000 });
  return page;
}

test("an admin can open the list and switch between kinds", { timeout: 60000 }, async () => {
  const page = await signedIn(true);
  await page.getByRole("button", { name: "User menu" }).click();
  await page.getByRole("link", { name: "Mikvahs" }).click();
  await page.getByRole("heading", { name: "The West Side Mikvah", exact: true }).waitFor();
  await page.getByRole("button", { name: "Men", exact: true }).click();
  await page.getByRole("heading", { name: "Dombrov Mikvah" }).waitFor();
  assert.ok(await page.getByText("Not confirmed. Only admins see this one.").count() > 0);
});
test("someone else has no link and cannot see an unconfirmed listing", { timeout: 60000 }, async () => {
  const page = await signedIn(false);
  await page.getByRole("button", { name: "User menu" }).click();
  await page.getByRole("link", { name: "Settings", exact: true }).waitFor();
  assert.equal(await page.getByRole("link", { name: "Mikvahs" }).count(), 0);
  await page.goto(BASE + "/mikvahs");
  assert.equal((await page.content()).includes("212-579-2011"), false);
});
