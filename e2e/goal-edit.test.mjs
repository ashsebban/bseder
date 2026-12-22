// A goal's tracking mode must survive the edit form, account save, and reload.
// Uses the production app and throwaway MySQL setup documented in auth.test.mjs.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { chromium } from "playwright";
import { BASE, startApp } from "./harness.mjs";

const EMAIL = "goal-editor@example.test";
const PASSWORD = "first-password-123";
let app, db, browser, goal;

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
  const user = await db.user.create({ data: {
    email: EMAIL, displayName: "Goal Editor", passwordHash: await bcrypt.hash(PASSWORD, 12), onboardingComplete: true,
  } });
  await db.userPreferences.create({ data: { userId: user.id } });
  goal = await db.goal.create({ data: {
    id: randomUUID(), userId: user.id, title: "Read Mishnah", cadence: "daily", measure: "binary", status: "ongoing",
    description: "Keep this description", emoji: "📚", totalTarget: 120,
    milestones: { create: { id: randomUUID(), label: "Keep this milestone", sortOrder: 0 } },
  } });
});

async function openEdit(page) {
  await page.getByRole("button", { name: goal.title, exact: true }).first().click();
  await page.getByRole("button", { name: "Edit goal", exact: true }).click();
  return page.getByRole("dialog", { name: "Edit Daily Goal" });
}

test("changing a saved goal between binary and numeric survives database saves and browser reloads", { timeout: 120000 }, async () => {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, timezoneId: "UTC" });
  const page = await context.newPage();
  try {
    await page.goto(BASE + "/auth/sign-in");
    await page.fill('input[type="email"]', EMAIL);
    await page.fill('input[type="password"]', PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/planner/, { timeout: 15000 });
    await page.goto(BASE + "/goals");
    await page.waitForLoadState("networkidle");

    let dialog = await openEdit(page);
    await dialog.locator('select:has(option[value="quantified"])').selectOption("quantified");
    await dialog.locator('input[type="number"]').first().fill("12");
    const numericSave = page.waitForResponse(r => r.url().endsWith("/api/goals") && r.request().method() === "PUT" &&
      r.request().postDataJSON().goals?.some(g => g.id === goal.id && g.type === "quantified" && g.target === 12));
    await dialog.getByRole("button", { name: "Update Goal", exact: true }).click();
    assert.equal((await numericSave).status(), 200);
    assert.equal((await db.goal.findUniqueOrThrow({ where: { id: goal.id } })).measure, "numeric", "the selected tracking mode reaches MySQL");

    await page.reload();
    await page.waitForLoadState("networkidle");
    const numericRead = await (await page.request.get(BASE + "/api/goals")).json();
    const numeric = numericRead.goals.find(g => g.id === goal.id);
    assert.equal(numeric.type, "quantified", "the fresh browser receives numeric tracking");
    assert.equal(numeric.target, 12);
    assert.equal(numeric.description, "Keep this description");
    assert.equal(numeric.emoji, "📚");
    assert.equal(numeric.totalTarget, 120);
    assert.equal(numeric.milestones[0].label, "Keep this milestone");

    dialog = await openEdit(page);
    await dialog.locator('select:has(option[value="quantified"])').selectOption("binary");
    const binarySave = page.waitForResponse(r => r.url().endsWith("/api/goals") && r.request().method() === "PUT" &&
      r.request().postDataJSON().goals?.some(g => g.id === goal.id && g.type === "binary"));
    await dialog.getByRole("button", { name: "Update Goal", exact: true }).click();
    assert.equal((await binarySave).status(), 200);
    assert.equal((await db.goal.findUniqueOrThrow({ where: { id: goal.id } })).measure, "binary", "tracking can be changed back");
    await page.reload();
    const binaryRead = await (await page.request.get(BASE + "/api/goals")).json();
    const binary = binaryRead.goals.find(g => g.id === goal.id);
    assert.equal(binary.type, "binary");
    assert.equal(binary.target, undefined);
    assert.equal(binary.milestones[0].label, "Keep this milestone");
  } finally { await context.close(); }
});
