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

async function signIn(viewport = { width: 390, height: 844 }) {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport, timezoneId: "UTC" });
  const page = await context.newPage();
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', EMAIL);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/planner/, { timeout: 15000 });
  await settle(page);
  return page;
}
const settle = async (page) => { await page.waitForLoadState("networkidle"); await page.waitForTimeout(3000); };
async function put(page, kind, rows) {
  const { revision } = await (await page.request.get(`${BASE}/api/${kind}`)).json();
  const res = await page.request.put(`${BASE}/api/${kind}`, { headers: { "X-Sync-Revision": revision }, data: { [kind]: rows } });
  assert.equal(res.status(), 200, `${kind} saved`);
}
const isoDay = (offset = 0) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
const liveRows = () => db.assignment.findMany({ where: { userId: user.id, deletedAt: null } });

test("on a phone a task can lose its time or be deleted, and a skipped daily goal stays away", { timeout: 180000 }, async () => {
  const phone = await signIn();
  const [task, daily] = [randomUUID(), randomUUID()];
  await put(phone, "goals", [
    { id: task, title: "Buy candles", cadence: "one-time", type: "binary", status: "ongoing", adhoc: true },
    { id: daily, title: "Read Mishnah", cadence: "daily", type: "binary", status: "ongoing" }]);
  await put(phone, "assignments", [
    { id: randomUUID(), goalId: task, date: isoDay(), completed: false, scheduledTime: "08:00", durationMins: 30 },
    { id: randomUUID(), goalId: daily, date: isoDay(), completed: false, scheduledTime: "10:00", durationMins: 30 }]);
  await phone.goto(BASE + "/planner?view=day&date=" + isoDay());
  await settle(phone);
  const edit = (title) => phone.getByRole("button", { name: "Edit schedule for " + title, exact: true });
  const sheet = phone.getByRole("dialog");

  await edit("Buy candles").click();
  await sheet.getByRole("button", { name: "Remove time" }).click();
  await phone.waitForTimeout(3000);
  assert.equal((await liveRows()).find((a) => a.goalId === task)?.scheduledTime ?? null, null, "the time is gone and the task is kept");
  assert.equal(await edit("Buy candles").count(), 0);

  await edit("Read Mishnah").click();
  await sheet.getByRole("button", { name: "Skip this day" }).click();
  await phone.waitForTimeout(3000);
  await phone.reload();
  await settle(phone);
  await phone.getByRole("button", { name: /^Goals,/ }).click();
  assert.equal(await sheet.getByText("Read Mishnah").count(), 0, "today's Mishnah doesn't come back");
  await sheet.getByRole("button", { name: "Plan Buy candles" }).click();
  await phone.getByRole("button", { name: "Delete task" }).click();
  await phone.getByRole("button", { name: "Yes, delete it" }).click();
  await phone.waitForTimeout(3000);
  const goals = await db.goal.findMany({ where: { userId: user.id, deletedAt: null } });
  assert.deepEqual(goals.map((g) => g.title), ["Read Mishnah"], "the task is deleted and the daily goal is not");
});

test("a once-a-week goal shows done on Goals until its next day", { timeout: 120000 }, async () => {
  const phone = await signIn();
  const id = randomUUID();
  const last = isoDay(-1); // yesterday, so its next day is six days off
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(last + "T12:00:00Z").getUTCDay()];
  await put(phone, "goals", [{ id, title: "Weekly call", cadence: "weekly", type: "binary", status: "ongoing", activeDays: [day] }]);
  await phone.goto(BASE + "/goals");
  await settle(phone);
  await phone.getByRole("button", { name: "Mark done: Weekly call" }).filter({ visible: true }).click();
  await phone.getByRole("button", { name: "Mark incomplete: Weekly call" }).filter({ visible: true }).waitFor();
  await phone.getByText("1/1 met").filter({ visible: true }).first().waitFor();
  await phone.waitForTimeout(3000);
  assert.deepEqual((await liveRows()).map((a) => [a.date.toISOString?.().slice(0, 10) ?? a.date, a.completed]), [[last, true]], "saved on its own day");
});

test("a twice-a-day goal is counted on its own row on Goals", { timeout: 120000 }, async () => {
  const phone = await signIn();
  const id = randomUUID();
  await put(phone, "goals", [{ id, title: "Learn Torah", cadence: "daily", type: "quantified", status: "ongoing", target: 2, targetUnit: "Times" }]);
  await phone.goto(BASE + "/goals");
  await settle(phone);
  const button = (name) => phone.getByRole("button", { name }).filter({ visible: true });
  await button("Add one: Learn Torah, 0 of 2").click();
  await phone.getByText("1 of 2 times today").filter({ visible: true }).waitFor();
  await button("Add one: Learn Torah, 1 of 2").click();
  await phone.getByText("1/1 met").filter({ visible: true }).first().waitFor();
  await phone.waitForTimeout(3000);
  await phone.reload();
  await settle(phone);
  await button("Take one back: Learn Torah, 2 of 2").click();
  await phone.getByText("1 of 2 times today").filter({ visible: true }).waitFor();
  await phone.waitForTimeout(3000);
  assert.equal((await liveRows()).filter((a) => a.completed).length, 1, "one time is saved as done");

  // The same row on a computer, where it is laid out in columns.
  await phone.setViewportSize({ width: 1300, height: 900 });
  await button("Add one: Learn Torah, 1 of 2").click();
  await button("Take one back: Learn Torah, 2 of 2").click();
  await phone.getByRole("button", { name: "Take one back: Learn Torah", exact: true }).click();
  await phone.getByText("0 of 2 times today").filter({ visible: true }).waitFor();
  await phone.getByText("Learn Torah", { exact: true }).filter({ visible: true }).hover();
  await phone.getByRole("button", { name: "Edit goal", exact: true }).click();
  await phone.getByRole("dialog").first().waitFor();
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
  await phone.getByRole("button", { name: "Set time" }).click();
  await phone.waitForTimeout(4000);

  const rows = await db.assignment.findMany({ where: { userId: user.id, deletedAt: null } });
  assert.deepEqual(rows.map((a) => a.scheduledTime), ["08:00"], "the time reached the server");

  await phone.reload();
  await phone.waitForLoadState("networkidle");
  await phone.waitForTimeout(3000);
  assert.deepEqual((await db.assignment.findMany({ where: { userId: user.id, deletedAt: null } })).map((a) => a.scheduledTime), ["08:00"], "and is still there after a reload");
  assert.equal(await phone.getByText("Read Mishnah", { exact: true }).filter({ visible: true }).count(), 1, "today shows it once, not twice");
});
