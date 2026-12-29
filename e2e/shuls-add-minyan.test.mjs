// Browser test: a minyan added on the Shuls page reaches the server straight away, with its
// shul. Shul schedules are faked, so no outside service is needed. Setup steps are at the top
// of auth.test.mjs.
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
  await db.userPreferences.create({ data: { userId: user.id } });
});

test("a minyan added on the Shuls page is saved to the account with its shul", { timeout: 120000 }, async () => {
  const context = await browser.newContext({
    ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, timezoneId: "UTC",
    geolocation: { latitude: 40.7, longitude: -74.0 }, permissions: ["geolocation"],
  });
  const page = await context.newPage();
  const time = new Date(Date.now() + 3 * 3600e3).toISOString().slice(11, 16);
  await page.route("**/api/minyanim?**", (route) => {
    const prayer = new URL(route.request().url()).searchParams.get("prayer");
    const shul = { shulId: "s1", shulName: "Test Shul", address: "1 Main St", lat: 40.7, lng: -74, nusach: "ashkenaz", distanceMiles: 0.3 };
    route.fulfill({ json: { shulGroups: [{ ...shul, occurrences: [{ ...shul, key: `k-${prayer}`, prayer, time, minutesUntil: 180 }] }] } });
  });
  await page.route("**/api/shuls/reverse-geocode**", (route) => route.fulfill({ json: { label: "New York" } }));
  await page.route(/openstreetmap|unpkg/, (route) => route.abort());

  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', EMAIL);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/planner/, { timeout: 15000 });
  await page.goto(BASE + "/shuls");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(3000);

  await page.getByRole("button", { name: /^Add .* minyan$/ }).first().click();
  await page.getByRole("status").filter({ hasText: "Added to your calendar" }).getByRole("link", { name: "See it" }).waitFor();
  await page.getByRole("button", { name: "List", exact: true }).click();
  await page.getByRole("button", { name: "Test Shul" }).filter({ visible: true }).click();
  const shul = page.getByRole("region", { name: "Selected shul" }).filter({ visible: true });
  await shul.getByRole("link", { name: "Directions" }).waitFor();
  assert.equal(await shul.getByRole("button", { name: "Added", exact: true }).isDisabled(), true, "the opened shul knows it was added");
  await page.waitForTimeout(4000); // no visit to the planner in between

  const rows = await db.assignment.findMany({ where: { userId: user.id, deletedAt: null } });
  assert.deepEqual(rows.map((a) => [a.scheduledTime, a.location]), [[time, "Test Shul · 1 Main St"]], "the minyan and its shul reached the server");
  const other = await (await page.request.get(`${BASE}/api/assignments`)).json();
  assert.equal(other.assignments[0]?.location, "Test Shul · 1 Main St", "another device gets the shul back");
});

test("at 2:53 AM, today lists tonight's Maariv", { timeout: 120000 }, async () => {
  const context = await browser.newContext({
    ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, timezoneId: "America/New_York",
    geolocation: { latitude: 40.7, longitude: -74.0 }, permissions: ["geolocation"],
  });
  const page = await context.newPage();
  await page.route("**/api/minyanim?**", (route) => {
    const prayer = new URL(route.request().url()).searchParams.get("prayer");
    const shul = { shulId: "s1", shulName: "Test Shul", address: "1 Main St", lat: 40.7, lng: -74, nusach: "ashkenaz", distanceMiles: 0.3 };
    route.fulfill({ json: { shulGroups: [{ ...shul, occurrences: [{ ...shul, key: `k-${prayer}`, prayer, time: "21:00", minutesUntil: 1087 }] }] } });
  });
  await page.route("**/api/shuls/reverse-geocode**", (route) => route.fulfill({ json: { label: "New York" } }));
  await page.route(/openstreetmap|unpkg/, (route) => route.abort());
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', EMAIL);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/planner/, { timeout: 15000 });
  await page.clock.setFixedTime(new Date("2026-12-23T02:53:00-05:00"));
  await page.goto(BASE + "/shuls");
  await page.getByRole("button", { name: "Maariv", exact: true }).first().click();
  // Phones open on the map, so the list is there but not shown.
  await page.getByText("1 shuls with times").first().waitFor({ state: "attached", timeout: 15000 });
  assert.equal(await page.getByText("No Maariv times listed today").count(), 0);
});
