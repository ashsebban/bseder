// Browser tests for a device's first sync, and for malformed saves. Setup steps are at the
// top of auth.test.mjs.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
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

async function signedIn() {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, timezoneId: "UTC" });
  const page = await context.newPage();
  // Only the sign-in page loads before the starter goals are in place, so no sync happens first.
  await page.route(/\/planner/, (route) => route.fulfill({ body: "<html><body>hold</body></html>", contentType: "text/html" }));
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', EMAIL);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/planner/, { timeout: 15000 });
  await page.unroute(/\/planner/);
  return page;
}

test("starter goals chosen during onboarding reach the account, with no review prompt", { timeout: 120000 }, async () => {
  const page = await signedIn();
  // Onboarding saves the chosen starter goals in the browser; the planner opens next.
  await page.evaluate(({ key, goals }) => localStorage.setItem(key, JSON.stringify(goals)), {
    key: `steinberg_goals.v1::${user.id}`,
    goals: [{ id: randomUUID(), title: "Read Mishnah", cadence: "daily", type: "binary", status: "ongoing" }],
  });
  await page.goto(BASE + "/planner");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(3000);

  assert.deepEqual((await db.goal.findMany({ where: { userId: user.id, deletedAt: null } })).map((g) => g.title), ["Read Mishnah"], "the starter goal was saved");
  assert.equal(await page.getByText("Not synced yet").count(), 0, "no review prompt");
});

test("a malformed goal is refused with 400 and changes nothing", { timeout: 60000 }, async () => {
  const page = await signedIn();
  const read = async () => (await page.request.get(`${BASE}/api/goals`)).json();
  const first = await read();
  const ok = await page.request.put(`${BASE}/api/goals`, { headers: { "X-Sync-Revision": first.revision }, data: { goals: [{ id: randomUUID(), title: "Read Mishnah", cadence: "daily", type: "binary", status: "ongoing" }] } });
  assert.equal(ok.status(), 200);
  const before = await read();
  const bad = await page.request.put(`${BASE}/api/goals`, { headers: { "X-Sync-Revision": before.revision }, data: { goals: [{ id: randomUUID(), title: "Missing cadence and type" }] } });
  assert.equal(bad.status(), 400);
  assert.deepEqual((await read()).goals.map((g) => g.title), ["Read Mishnah"], "the earlier goal is untouched");
});
