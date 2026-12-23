// Browser test: who sees which mikvahs.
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
async function signedIn({ isAdmin = false, gender }) {
  const email = "sam@example.test";
  const user = await db.user.create({ data: { email, displayName: "Sam", isAdmin, passwordHash: await bcrypt.hash(PASSWORD, 12), onboardingComplete: true } });
  await db.userPreferences.create({ data: { userId: user.id, gender } });
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, timezoneId: "UTC" })).newPage();
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/planner/, { timeout: 15000 });
  return page;
}

async function openFromMenu(page) {
  await page.getByRole("button", { name: "User menu" }).click();
  await page.getByRole("link", { name: "Mikvahs" }).click();
  await page.waitForURL(/\/mikvahs/);
}

test("a woman sees women's and keilim mikvahs, and none we couldn't check", { timeout: 60000 }, async () => {
  const page = await signedIn({ gender: "female" });
  await openFromMenu(page);
  await page.getByRole("heading", { name: "The West Side Mikvah", exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Men", exact: true }).count(), 0);
  assert.equal(await page.getByText("The Rennert Mikvah").count(), 0);
});
test("a man sees men's and keilim mikvahs", { timeout: 60000 }, async () => {
  const page = await signedIn({ gender: "male" });
  await openFromMenu(page);
  await page.getByRole("heading", { name: "The West Side Mikvah (men)" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Women", exact: true }).count(), 0);
  assert.equal(await page.getByText("Dombrov Mikvah").count(), 0);
});
test("an admin also sees the ones held back", { timeout: 60000 }, async () => {
  const page = await signedIn({ isAdmin: true, gender: "male" });
  await openFromMenu(page);
  await page.getByRole("button", { name: "Men", exact: true }).click();
  await page.getByRole("heading", { name: "Dombrov Mikvah" }).waitFor();
});
