// Browser test: a ZIP-code / "My location" location belongs to the account, not to one
// browser. Setup steps are at the top of auth.test.mjs.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { chromium } from "playwright";
import { BASE, startApp } from "./harness.mjs";

const EMAIL = "sam@example.test";
const PASSWORD = "first-password-123";
const TEANECK = { label: "Teaneck, NJ 07666", lat: 40.89, lng: -74.01, tzid: "America/New_York" };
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
  await db.userPreferences.create({ data: { userId: user.id } });
});

async function device() {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, timezoneId: "UTC" });
  const page = await context.newPage();
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', EMAIL);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/planner/, { timeout: 15000 });
  await page.waitForLoadState("networkidle");
  return page;
}

test("a ZIP-code location set in one browser reaches the account and shows on a new device", { timeout: 120000 }, async () => {
  // Before this change the location was kept in the browser only. That is the situation of
  // anyone who set one already: their browser has it, the account doesn't.
  const phone = await device();
  await phone.evaluate(({ key, location }) => {
    const current = JSON.parse(localStorage.getItem(key) ?? "{}");
    localStorage.setItem(key, JSON.stringify({ ...current, locationKey: "zip", customLocation: location, missedBehavior: "forgive" }));
  }, { key: `planner.calendar-preferences.v1::${user.id}`, location: TEANECK });
  await phone.reload();
  await phone.waitForLoadState("networkidle");
  await phone.waitForTimeout(2000);

  const saved = await db.userPreferences.findFirst();
  assert.deepEqual(
    [saved.locationKey, saved.customLocationLabel, saved.customLocationLat, saved.customLocationLng, saved.customLocationTzid, saved.missedBehavior],
    ["zip", TEANECK.label, TEANECK.lat, TEANECK.lng, TEANECK.tzid, "forgive"],
    "the account now has the location and the missed-day setting");

  const laptop = await device();
  await laptop.waitForTimeout(1500);
  assert.equal(await laptop.getByText("Teaneck", { exact: true }).filter({ visible: true }).count() > 0, true, "a new device shows Teaneck, not \"Set city\"");
});
