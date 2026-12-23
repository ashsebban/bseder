// Browser test: giving a recurring goal a time on the planner is saved to the server.
// Setup steps are at the top of auth.test.mjs.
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

test("giving a daily goal a time on the planner is saved to the server", { timeout: 120000 }, async () => {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, timezoneId: "UTC" });
  const phone = await context.newPage();
  await phone.goto(BASE + "/auth/sign-in");
  await phone.fill('input[type="email"]', EMAIL);
  await phone.fill('input[type="password"]', PASSWORD);
  await phone.click('button[type="submit"]');
  await phone.waitForURL(/\/planner/, { timeout: 15000 });
  // Let the page finish loading and its first save before the other device adds a goal, as
  // planner-sync.test.mjs does. Adding it while that first save was still running made this
  // test fail now and then on pull requests (the planner then showed no "Plan Read Mishnah").
  // What happens when two devices save at once is checked in planner-sync.test.mjs.
  await phone.waitForLoadState("networkidle");
  await phone.waitForTimeout(3000);
  // Add the goal the way another device would. If the planner still saves at the same moment,
  // a refused save (409) is retried once with the newer revision.
  const goal = { id: randomUUID(), title: "Read Mishnah", cadence: "daily", type: "binary", status: "ongoing" };
  let status = 0;
  for (let attempt = 0; attempt < 2 && status !== 200; attempt += 1) {
    const current = await (await phone.request.get(`${BASE}/api/goals`)).json();
    status = (await phone.request.put(`${BASE}/api/goals`, { headers: { "X-Sync-Revision": current.revision }, data: { goals: [...current.goals, goal] } })).status();
  }
  assert.equal(status, 200, "the goal was created");
  await phone.reload();
  await phone.waitForLoadState("networkidle");
  await phone.waitForTimeout(3000);

  // Today's Read Mishnah is a recurring item the planner makes up; it isn't stored yet.
  const plan = phone.getByRole("button", { name: "Plan Read Mishnah" }).filter({ visible: true }).first();
  if (!(await plan.waitFor({ timeout: 15000 }).then(() => true, () => false))) {
    // Say what the page shows instead, so a failure here can be understood from the log.
    const shown = await phone.locator("button, h1, h2, [role=status]").filter({ visible: true }).evaluateAll((els) => els.map((e) => (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 60)).filter(Boolean));
    assert.fail(`No "Plan Read Mishnah" button. Goals on the server: ${JSON.stringify((await (await phone.request.get(`${BASE}/api/goals`)).json()).goals?.map((g) => g.title))}. The page shows: ${JSON.stringify(shown)}`);
  }
  await plan.click();
  await phone.getByLabel("Start time").fill("08:00");
  await phone.getByRole("button", { name: "Add to schedule" }).click();
  await phone.waitForTimeout(4000);

  const rows = await db.assignment.findMany({ where: { userId: user.id, deletedAt: null } });
  assert.deepEqual(rows.map((a) => a.scheduledTime), ["08:00"], "the time reached the server");

  await phone.reload();
  await phone.waitForLoadState("networkidle");
  await phone.waitForTimeout(3000);
  assert.deepEqual((await db.assignment.findMany({ where: { userId: user.id, deletedAt: null } })).map((a) => a.scheduledTime), ["08:00"], "and is still there after a reload");
  assert.equal(await phone.getByText("Read Mishnah", { exact: true }).filter({ visible: true }).count(), 1, "today shows it once, not twice");
});
