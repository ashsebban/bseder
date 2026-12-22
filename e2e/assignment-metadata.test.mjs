// Verify split-session metadata crosses the API/database boundary. Setup: auth.test.mjs.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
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
after(async () => { await browser?.close(); await app?.stop(); });
beforeEach(async () => {
  await db.authRateBucket.deleteMany({});
  await db.assignment.deleteMany({});
  await db.goal.deleteMany({});
  await db.userPreferences.deleteMany({});
  await db.user.deleteMany({});
  user = await db.user.create({ data: { email: EMAIL, displayName: "Sam", passwordHash: await bcrypt.hash(PASSWORD, 12), onboardingComplete: true } });
  await db.userPreferences.create({ data: { userId: user.id } });
  goal = await db.goal.create({ data: { userId: user.id, title: "Read Mishnah", cadence: "weekly", measure: "numeric", target: 10, status: "ongoing" } });
});

async function signedIn() {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, timezoneId: "UTC" });
  const page = await context.newPage();
  // Keep browser autosaves out of these authenticated API assertions.
  await page.route(/\/planner/, route => route.fulfill({ body: "<html><body>hold</body></html>", contentType: "text/html" }));
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', EMAIL);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/planner/, { timeout: 15000 });
  return page;
}

test("a split session retains its group across a database save and another browser", { timeout: 60000 }, async () => {
  const first = await signedIn();
  const sessionGroupId = `split-${randomUUID()}`;
  const rows = [
    { id: randomUUID(), goalId: goal.id, date: "2026-06-04", targetAmount: 3, completed: true, completedAt: "10:15", sessionGroupId },
    { id: randomUUID(), goalId: goal.id, date: "2026-06-04", targetAmount: 7, completed: false, sessionGroupId },
  ];
  const state = await (await first.request.get(BASE + "/api/assignments")).json();
  const save = await first.request.put(BASE + "/api/assignments", { headers: { "X-Sync-Revision": state.revision }, data: { assignments: rows } });
  assert.equal(save.status(), 200, await save.text());

  const second = await signedIn();
  const read = await (await second.request.get(BASE + "/api/assignments")).json();
  const persisted = read.assignments.filter(row => row.goalId === goal.id);
  assert.equal(persisted.length, 2, "both fragments reached the account");
  assert.deepEqual(persisted.map(row => row.sessionGroupId), [sessionGroupId, sessionGroupId], "a new browser can still recognize one split session");
  assert.equal(persisted.reduce((sum, row) => sum + row.targetAmount, 0), 10);
  const stored = await db.assignment.findMany({ where: { userId: user.id, deletedAt: null }, select: { sessionGroupId: true } });
  assert.deepEqual(stored.map(row => row.sessionGroupId), [sessionGroupId, sessionGroupId], "the grouping is stored in MySQL, not only a browser cache");

  const invalid = await first.request.put(BASE + "/api/assignments", {
    headers: { "X-Sync-Revision": read.revision },
    data: { assignments: [{ ...rows[0], sessionGroupId: { invalid: true } }] },
  });
  assert.equal(invalid.status(), 400, "a malformed group is refused before replacing any sessions");
  const unchanged = await (await second.request.get(BASE + "/api/assignments")).json();
  assert.equal(unchanged.assignments.length, 2, "invalid metadata leaves both fragments intact");
  assert.equal(unchanged.revision, read.revision, "invalid metadata does not change the snapshot revision");

  // Removing grouping is an intentional edit too: the old value must not linger.
  const clear = await first.request.put(BASE + "/api/assignments", {
    headers: { "X-Sync-Revision": read.revision },
    data: { assignments: rows.map(({ sessionGroupId: _group, ...row }) => row) },
  });
  assert.equal(clear.status(), 200, await clear.text());
  const cleared = await (await second.request.get(BASE + "/api/assignments")).json();
  assert.ok(cleared.assignments.every(row => row.sessionGroupId === undefined), "removing grouping persists as well");
  assert.equal(await db.assignment.count({ where: { userId: user.id, sessionGroupId: { not: null } } }), 0);
});
