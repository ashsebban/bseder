// Browser test: the sign-up question reaches the account and changes which goals are offered.
// Setup steps are at the top of auth.test.mjs.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { chromium } from "playwright";
import { BASE, startApp } from "./harness.mjs";

const EMAIL = "sara@example.test";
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
  user = await db.user.create({ data: { email: EMAIL, passwordHash: await bcrypt.hash(PASSWORD, 12), onboardingComplete: false } });
});

async function signIn() {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, timezoneId: "UTC" });
  const page = await context.newPage();
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', EMAIL);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/(onboarding|planner)/, { timeout: 15000 });
  return page;
}

test("a woman signing up is not offered Tefillin, there or on another device", { timeout: 120000 }, async () => {
  const page = await signIn();
  await page.goto(BASE + "/onboarding");
  await page.getByRole("button", { name: "Set up my planner" }).click();
  await page.getByPlaceholder("Your name").fill("Sara");
  const next = page.getByRole("button", { name: /^Next →/ });
  assert.equal(await next.isDisabled(), true, "the question needs an answer");

  // Picked as a man first, then changed: the Tefillin goal must not stay selected.
  await page.getByRole("button", { name: "Man", exact: true }).click();
  await next.click();
  await next.click();
  await page.getByRole("button", { name: /^Template/ }).click();
  await page.getByText("Tefillin", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Add", exact: true }).first().click();
  const back = page.getByRole("button", { name: "Back", exact: true });
  await back.click();
  await back.click();
  await back.click();
  await page.getByRole("button", { name: "Woman", exact: true }).click();
  await next.click();
  await next.click();
  await page.getByRole("button", { name: /^Template/ }).click();
  await page.getByText("Hadlakat Neirot", { exact: true }).waitFor(); // Shabbos comes first for women
  const nextTopic = page.getByRole("button", { name: "Next topic" });
  while (!(await page.getByText("Shacharis", { exact: true }).count())) await nextTopic.click();
  assert.equal(await page.getByText("Tefillin", { exact: true }).count(), 0);
  assert.equal(await page.getByText(/1 goal selected/).count(), 0);
  await back.click();
  await page.getByRole("button", { name: "Skip goal setup" }).click();
  await page.getByRole("button", { name: /^Go to my planner/ }).click();
  await page.waitForURL(/\/planner/, { timeout: 15000 });
  assert.equal((await db.userPreferences.findUnique({ where: { userId: user.id } })).gender, "female");

  // Four pages like everyone, with Mikvahs in place of Shuls, which is under More.
  const bar = page.getByRole("navigation", { name: "Mobile navigation" }), pages = () => bar.getByRole("link").allInnerTexts();
  await bar.getByRole("link", { name: "Mikvahs" }).waitFor();
  assert.deepEqual(await pages(), ["Calendar", "Goals", "Mikvahs", "Shabbos"]);
  await bar.getByRole("button", { name: /^More/ }).click();
  const more = page.getByRole("dialog", { name: "More" }), editor = page.getByRole("dialog", { name: "Edit menu" });
  await more.getByRole("link", { name: "Shuls" }).waitFor();
  const inEditor = (name) => editor.getByRole("button", { name, exact: true });

  // She can switch them by tapping one and then the other, and the menu keeps it after a reload.
  await more.getByRole("button", { name: "Edit menu" }).click();
  await inEditor("Mikvahs").click();
  await inEditor("Shuls").click();
  await inEditor("Done").click();
  await page.reload();
  await bar.getByRole("link", { name: "Shuls" }).waitFor();
  assert.deepEqual(await pages(), ["Calendar", "Goals", "Shuls", "Shabbos"]);

  // Settings opens the same place.
  await page.goto(BASE + "/settings?tab=appearance");
  await page.getByRole("button", { name: /^Edit menu/ }).click();
  await inEditor("Reset menu").click();
  await inEditor("Done").click();
  await bar.getByRole("link", { name: "Mikvahs" }).waitFor();

  // So does holding the menu. Dragging moves a page, and the others make room.
  const middle = async (locator) => { const b = await locator.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  await page.mouse.move(...await middle(bar.getByRole("link", { name: "Goals" })));
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.up();
  await editor.waitFor();
  assert.match(page.url(), /settings/, "holding a page doesn't open it");
  await page.mouse.move(...await middle(inEditor("Shopping")));
  await page.mouse.down();
  await page.mouse.move(...await middle(inEditor("Goals")), { steps: 12 });
  await page.waitForTimeout(300); // it notices where the page is a moment after the mouse gets there
  await page.mouse.up();
  await page.waitForTimeout(400); // a tap right on the heels of a drag is ignored
  await inEditor("Done").click();
  await page.reload();
  await bar.getByRole("link", { name: "Shopping" }).waitFor();
  assert.deepEqual(await pages(), ["Calendar", "Shopping", "Goals", "Mikvahs"], "the fourth went under More");

  const other = await signIn();
  await other.goto(BASE + "/goals");
  await other.waitForLoadState("networkidle");
  await other.getByRole("button", { name: /discover|browse/i }).first().click();
  await other.getByText("Shacharis", { exact: true }).first().waitFor();
  assert.equal(await other.getByText("Tefillin", { exact: true }).count(), 0);
});
