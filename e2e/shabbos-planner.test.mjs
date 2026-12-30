// Browser test: the Shabbos planner saves to the account, can't be overwritten by an old copy, and is private.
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
  await db.userPreferences.create({ data: { userId: user.id, gender, locationKey: "new-york" } });
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, timezoneId: "UTC" })).newPage();
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/planner/, { timeout: 15000 });
  return { page, user };
}

const shopping = async (userId) => (await db.shabbosPlan.findFirst({ where: { userId, endsOn: "shopping" } }))?.data;
const saved = async (userId) => (await db.shabbosPlan.findFirst({ where: { userId, endsOn: { not: "shopping" } }, orderBy: { endsOn: "desc" } }))?.data;
const open = (page, part) => page.getByRole("group", { name: "Parts of the Shabbos page" }).getByRole("button", { name: part }).click();
async function until(check) {
  for (let i = 0; i < 40; i += 1) { if (await check()) return; await new Promise(r => setTimeout(r, 250)); }
  assert.fail("not saved in time");
}

test("a woman plans a meal, finds it after a reload, and copies the last menu", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn({ gender: "female" });
  await db.shabbosPlan.create({ data: { userId: user.id, endsOn: "2020-01-04", data: { meals: [{ id: "night-0", guests: [{ id: "g", name: "Old Guest" }], dishes: [{ id: "d", text: "Potato kugel", done: true }] }], shopping: [] } } });
  await page.goto(BASE + "/shabbos");
  await open(page, "Meals");
  await page.getByRole("button", { name: /Copy last time/ }).click();
  await page.getByText("Potato kugel").waitFor();
  assert.equal(await page.getByText("Old Guest").count(), 0);
  await page.getByRole("button", { name: "Add guests" }).click();
  await page.getByLabel("Search people").fill("Rivky");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Done, 1 guest" }).click();
  await page.getByRole("button", { name: "Rivky", exact: true }).click();
  await page.getByRole("button", { name: "One more" }).click();
  await page.getByRole("button", { name: "Open Rivky’s card" }).click();
  await page.getByRole("button", { name: "Edit Rivky" }).click();
  await page.getByLabel("Allergies", { exact: true }).fill("Peanuts");
  await page.getByRole("button", { name: "Save", exact: true }).first().click();
  await page.getByText("Peanuts").waitFor();
  await page.getByRole("link", { name: "Back to the meal" }).click();
  await page.getByRole("button", { name: "Rivky and 1 more, has allergies" }).waitFor();
  await page.getByLabel("Add to Soup").fill("Chicken soup");
  await page.keyboard.press("Enter");
  await until(async () => (await saved(user.id)).meals[0].dishes.some(d => d.text === "Chicken soup" && d.course === "Soup"));
  assert.equal(JSON.stringify(await saved(user.id)).includes("Peanuts"), false);
  // The other meals stay in view, and leaving a line without pressing Enter still keeps what was typed.
  await page.getByRole("button", { name: /^Shabbos lunch/ }).click();
  await page.getByLabel("Add to Cholent").fill("Bubby’s cholent");
  await page.getByLabel("Add to Main").focus();
  await page.getByRole("button", { name: /^Friday night 2 guests · Potato kugel, Chicken soup/ }).waitFor();
  await until(async () => JSON.stringify(await saved(user.id)).includes("Bubby"));
  await page.getByRole("link", { name: "Shopping list" }).click();
  await page.waitForURL(/\/shopping$/);
  await page.getByRole("button", { name: "Store", exact: true }).click();
  await page.getByLabel("Store name").fill("Costco");
  await page.keyboard.press("Enter");
  await page.getByLabel("Add to the shopping list").fill("Grape juice");
  await page.keyboard.press("Enter");
  await until(async () => JSON.stringify(await shopping(user.id) ?? "").includes("Grape juice"));
  await page.reload();
  await page.getByRole("region", { name: "Costco" }).getByText("Grape juice", { exact: true }).waitFor();
  await page.getByRole("group", { name: "Filter by store" }).getByRole("button", { name: /^Costco/ }).click();
  await page.getByPlaceholder("Add for Costco").waitFor();
  await page.getByRole("group", { name: "Filter by store" }).getByRole("button", { name: /^All/ }).click();
  // Tapping the words opens it and doesn't tick the box. Closing without saving changes nothing.
  await page.getByRole("button", { name: "Grape juice", exact: true }).click();
  await page.getByLabel("Edit Grape juice").fill("Two grape juice");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Two grape juice", exact: true }).click();
  await page.getByLabel("Edit Two grape juice").fill("Nothing");
  await page.getByRole("button", { name: "Close" }).click();
  await until(async () => { const [item] = (await shopping(user.id)).shopping; return item.text === "Two grape juice" && !item.done; });
  await page.getByRole("button", { name: "Two grape juice", exact: true }).click();
  await page.getByLabel("Edit Two grape juice").fill("Grape juice");
  await page.getByLabel("Store for Two grape juice").selectOption("");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("region", { name: "Any store" }).getByText("Grape juice", { exact: true }).waitFor();
  await page.getByRole("checkbox", { name: "Grape juice" }).check({ force: true });
  await page.getByRole("region", { name: "In the cart" }).getByText("Grape juice", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Clear" }).click();
  await page.getByRole("button", { name: "Add Grape juice" }).click();
  await page.getByRole("checkbox", { name: "Grape juice" }).waitFor({ state: "attached" });
  await page.goto(BASE + "/shabbos?show=meals");
  // A guest with something to know is named twice: by their circle, and in the What to know list once it has loaded.
  for (const text of ["Rivky", "Chicken soup", "Potato kugel"]) await page.getByText(text, { exact: true }).first().waitFor();
  await page.getByRole("button", { name: "Rivky and 1 more, has allergies" }).click();
  await page.getByText("Allergies: Peanuts").waitFor();
});

test("leaving the page right after typing still saves", { timeout: 60000 }, async () => {
  const { page, user } = await signedIn({ gender: "female" });
  await page.goto(BASE + "/shopping");
  await page.getByLabel("Add to the shopping list").fill("Candles");
  await page.keyboard.press("Enter");
  await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Goals" }).click();
  await until(async () => JSON.stringify(await shopping(user.id) ?? "").includes("Candles"));
});

test("an old copy can't write over a newer one, and a stranger can't read it", { timeout: 60000 }, async () => {
  const { page, user } = await signedIn({ gender: "female" });
  const put = (revision, text) => page.evaluate(async ([revision, text]) => (await fetch("/api/shabbos-plan", { method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ date: "2026-12-26", revision, plan: { meals: [], shopping: [{ id: "a", text, done: false }] } }) })).status, [revision, text]);
  assert.equal(await put(0, "first"), 200);
  assert.equal(await put(1, "second"), 200);
  assert.equal(await put(1, "stale"), 409);
  assert.equal(await put(0, "stale"), 409);
  assert.equal((await saved(user.id)).shopping[0].text, "second");
  const stranger = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
  await stranger.goto(BASE + "/auth/sign-in");
  assert.equal(await stranger.evaluate(async () => (await fetch("/api/shabbos-plan?date=2026-12-26")).status), 401);
});

test("men can plan too", { timeout: 60000 }, async () => {
  const { page, user } = await signedIn({ gender: "male" });
  await page.goto(BASE + "/shabbos");
  await open(page, "Meals");
  await page.getByRole("button", { name: "Add guests" }).click();
  await page.getByLabel("Search people").fill("Dovid");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Done, 1 guest" }).click();
  await until(async () => JSON.stringify(await saved(user.id) ?? "").includes("Dovid"));
});
