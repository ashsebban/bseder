// Browser tests for how the planner saves when more than one device (or tab) is open.
// Runs against the real app and a throwaway MySQL database; setup steps are at the top of
// auth.test.mjs.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { chromium } from "playwright";
import { BASE, startApp } from "./harness.mjs";

const EMAIL = "sam@example.test";
const PASSWORD = "first-password-123";
const TODAY = new Date().toISOString().slice(0, 10);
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

async function device(path, viewport = { width: 390, height: 844 }) {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport, timezoneId: "UTC" });
  const page = await context.newPage();
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', EMAIL);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/planner/, { timeout: 15000 });
  if (path !== "/planner") await page.goto(BASE + path);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(3000); // let the page finish its first save
  return page;
}
// What another device does when it saves: read the latest copy with its revision, then write.
async function saveFromAnotherDevice(page, kind, change) {
  const current = await (await page.request.get(`${BASE}/api/${kind}`)).json();
  const res = await page.request.put(`${BASE}/api/${kind}`, { headers: { "X-Sync-Revision": current.revision }, data: { [kind]: change(current[kind]) } });
  assert.equal(res.status(), 200, `the other device's save of ${kind} works`);
}
// Switching to another app on a phone hides the tab.
const switchAway = (page) => page.evaluate(() => {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
  document.dispatchEvent(new Event("visibilitychange"));
});
const liveGoalTitles = async () => (await db.goal.findMany({ where: { userId: user.id, deletedAt: null }, orderBy: { title: "asc" } })).map((g) => g.title);
const goal = (title) => ({ id: randomUUID(), title, cadence: "daily", type: "binary", status: "ongoing" });

test("a goal added on another device survives the planner tab being hidden and reloaded", { timeout: 120000 }, async () => {
  const laptop = await device("/goals", { width: 1280, height: 900 });
  await saveFromAnotherDevice(laptop, "goals", (goals) => [...goals, goal("Read Mishnah")]);
  const phone = await device("/planner");

  await saveFromAnotherDevice(laptop, "goals", (goals) => [...goals, goal("Daven Mincha")]);
  await phone.waitForTimeout(3000);
  await switchAway(phone);
  await phone.waitForTimeout(2000);
  assert.deepEqual(await liveGoalTitles(), ["Daven Mincha", "Read Mishnah"], "hiding the planner keeps the other device's goal");

  await phone.reload();
  await phone.waitForLoadState("networkidle");
  await phone.waitForTimeout(3000);
  assert.deepEqual(await liveGoalTitles(), ["Daven Mincha", "Read Mishnah"], "reloading the planner keeps it too");
});

test("a session planned on another device survives the planner tab being hidden", { timeout: 120000 }, async () => {
  const laptop = await device("/goals", { width: 1280, height: 900 });
  const mishnah = goal("Read Mishnah");
  await saveFromAnotherDevice(laptop, "goals", (goals) => [...goals, mishnah]);
  const phone = await device("/planner");

  await saveFromAnotherDevice(laptop, "assignments", (rows) => [...rows, { id: randomUUID(), goalId: mishnah.id, date: TODAY, completed: false, scheduledTime: "08:00" }]);
  await phone.waitForTimeout(3000);
  await switchAway(phone);
  await phone.waitForTimeout(2000);
  const sessions = await db.assignment.findMany({ where: { userId: user.id, deletedAt: null } });
  assert.equal(sessions.length, 1, "the other device's session is still there");
  assert.equal(sessions[0].scheduledTime, "08:00");
});

test("a change made on the planner still reaches the server when you switch away right after", { timeout: 120000 }, async () => {
  const laptop = await device("/goals", { width: 1280, height: 900 });
  // Weekly, so it isn't already planned for today the way a daily goal is.
  await saveFromAnotherDevice(laptop, "goals", (goals) => [...goals, { ...goal("Read Mishnah"), cadence: "weekly" }]);
  const phone = await device("/planner");

  await phone.getByRole("button", { name: "Add something" }).click();
  await phone.getByRole("button", { name: /One of my goals/ }).click();
  await phone.getByRole("dialog", { name: "One of my goals" }).getByRole("button", { name: "Plan Read Mishnah" }).click();
  await switchAway(phone); // straight away, before the usual save delay
  await phone.waitForTimeout(2500);
  assert.equal(await db.assignment.count({ where: { userId: user.id, deletedAt: null } }), 1, "the planned session was saved");
});

test("when both devices change the same list, the planner keeps both changes instead of one wiping the other", { timeout: 120000 }, async () => {
  const laptop = await device("/goals", { width: 1280, height: 900 });
  const mishnah = goal("Read Mishnah");
  await saveFromAnotherDevice(laptop, "goals", (goals) => [...goals, mishnah, { ...goal("Learn Halacha"), cadence: "weekly" }]);
  const phone = await device("/planner");

  // The laptop plans tomorrow's Read Mishnah; the phone hasn't seen it yet.
  const tomorrow = new Date(Date.parse(TODAY) + 86400000).toISOString().slice(0, 10);
  await saveFromAnotherDevice(laptop, "assignments", (rows) => [...rows, { id: randomUUID(), goalId: mishnah.id, date: tomorrow, completed: false, scheduledTime: "07:30" }]);
  // The phone plans Learn Halacha for today. The server refuses that save at first, because
  // it was made from a copy without tomorrow's session.
  await phone.getByRole("button", { name: "Add something" }).click();
  await phone.getByRole("button", { name: /One of my goals/ }).click();
  await phone.getByRole("dialog", { name: "One of my goals" }).getByRole("button", { name: "Plan Learn Halacha" }).click();
  await phone.waitForTimeout(6000);

  const sessions = await db.assignment.findMany({ where: { userId: user.id, deletedAt: null }, include: { goal: true }, orderBy: { date: "asc" } });
  assert.deepEqual(sessions.map((a) => [a.goal.title, a.date.toISOString().slice(0, 10)]), [["Learn Halacha", TODAY], ["Read Mishnah", tomorrow]], "the phone's session and the laptop's session are both saved");
  assert.equal(await phone.getByText("Not synced yet").count(), 0, "it sorts itself out without asking you to retry");
});
