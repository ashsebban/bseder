// Browser test: switching between the men's and women's versions, and undoing it.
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
  return { page, user };
}

async function addGoal(userId, clientId, title) {
  const goal = await db.goal.create({ data: { userId, clientId, title, cadence: "daily", measure: "binary", source: clientId.startsWith("__") ? "preset" : "custom" } });
  await db.assignment.create({ data: { userId, goalId: goal.id, clientId: "done-" + clientId, date: new Date("2026-12-01T00:00:00Z"), completed: true, status: "completed" } });
  return goal;
}
async function setUp() {
  const { page, user } = await signedIn({ gender: "male" });
  const daf = await addGoal(user.id, "__pack_daf_yomi__", "Daf Yomi");
  await addGoal(user.id, "my-own", "Call my parents");
  await page.goto(BASE + "/goals");
  await page.getByText("Daf Yomi").first().waitFor();
  await page.goto(BASE + "/settings?tab=my-judaism");
  await page.getByRole("button", { name: "Woman", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Daf Yomi", { exact: true }).waitFor();
  assert.equal(await dialog.getByText("Call my parents").count(), 0);
  return { page, user, daf, dialog };
}
const live = async (userId) => (await db.goal.findMany({ where: { userId, deletedAt: null } })).map(g => g.title).sort();

test("cancel changes nothing; switching removes men's goals; undo brings them back with history", { timeout: 120000 }, async () => {
  const { page, user, daf, dialog } = await setUp();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  assert.deepEqual(await live(user.id), ["Call my parents", "Daf Yomi"]);

  await page.getByRole("button", { name: "Woman", exact: true }).click();
  await dialog.getByRole("button", { name: "Switch", exact: true }).click();
  await page.getByRole("button", { name: "Undo switch" }).waitFor();
  assert.deepEqual(await live(user.id), ["Call my parents"]);
  await page.goto(BASE + "/goals");
  await page.getByText("Call my parents").first().waitFor();
  await page.waitForTimeout(3000); // long enough for this browser's saved copy to sync
  assert.deepEqual(await live(user.id), ["Call my parents"], "the browser's copy doesn't bring it back");
  assert.equal(await page.getByText("Daf Yomi").count(), 0);

  await page.goto(BASE + "/settings?tab=my-judaism");
  await page.getByRole("button", { name: "Undo switch" }).click();
  await page.getByRole("button", { name: "Undo switch" }).waitFor({ state: "detached" });
  await page.getByRole("button", { name: "Man", exact: true, pressed: true }).waitFor();
  await page.goto(BASE + "/goals");
  await page.getByText("Daf Yomi").first().waitFor();
  await page.waitForTimeout(3000);
  assert.deepEqual(await live(user.id), ["Call my parents", "Daf Yomi"]);
  assert.equal(await db.assignment.count({ where: { goalId: daf.id, completed: true, deletedAt: null } }), 1);
});

test("after 24 hours the goals stay removed", { timeout: 120000 }, async () => {
  const { page, user, dialog } = await setUp();
  await dialog.getByRole("button", { name: "Switch", exact: true }).click();
  await page.getByRole("button", { name: "Undo switch" }).waitFor();
  await db.userPreferences.update({ where: { userId: user.id }, data: { versionSwitchedAt: new Date(Date.now() - 25 * 3600_000) } });
  await page.getByRole("button", { name: "Undo switch" }).click();
  await page.getByText("The 24 hours have passed").waitFor();
  await page.reload();
  await page.getByRole("button", { name: "Woman", exact: true, pressed: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Undo switch" }).count(), 0);
  assert.deepEqual(await live(user.id), ["Call my parents"]);
});

test("holding the light and dark button opens the themes; a tap still switches", { timeout: 60000 }, async () => {
  const { page } = await signedIn({ gender: "male" });
  const button = page.getByRole("button", { name: /Switch to (dark|light) mode/ });
  await button.click();
  await page.waitForFunction(() => document.documentElement.dataset.appearance === "dark");
  await button.click({ delay: 800 });
  await page.getByRole("dialog", { name: "Appearance" }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.appearance), "dark");
});
