// Browser test: a recipe goes on a Shabbos meal and what's missing goes on the shopping list; people's own recipes are theirs.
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
async function signedIn(name) {
  const user = await db.user.create({ data: { email: name.toLowerCase() + "@example.test", displayName: name, passwordHash: await bcrypt.hash(PASSWORD, 12), onboardingComplete: true } });
  await db.userPreferences.create({ data: { userId: user.id, gender: "female", locationKey: "new-york" } });
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, timezoneId: "UTC" })).newPage();
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', name.toLowerCase() + "@example.test");
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/planner/, { timeout: 15000 });
  return { user, page };
}
const post = (page, body) => page.evaluate(async (body) => { const r = await fetch("/api/recipes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; }, body);
const titles = (page) => page.evaluate(async () => (await (await fetch("/api/recipes")).json()).recipes.map(r => `${r.title} / ${r.from}`));

test("a recipe goes on a meal, and what's missing goes on the shopping list", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn("Rivky");
  await page.goto(BASE + "/shabbos?show=meals");
  await page.getByRole("button", { name: /^Shabbos lunch|^Friday night/ }).first().waitFor();
  await page.getByRole("link", { name: "Add from the cookbook" }).click();
  await page.waitForURL(/\/cookbook\?for=/);
  await page.getByText(/^Pick something for /).waitFor();
  await page.getByLabel("Dish category").selectOption("Eggs");
  await page.getByText("No recipes in this category yet.").waitFor();
  await page.getByLabel("Dish category").selectOption("Soup");
  await page.getByLabel("Search recipes").fill("parsnip");
  await page.getByRole("button", { name: /^Friday Night Chicken Soup/ }).click();
  await page.getByText(/This is a sample/).waitFor();
  await page.getByRole("button", { name: "Add to a Shabbos meal" }).click();
  await page.getByRole("button", { name: /^Add, with 7 to buy/ }).waitFor();
  await page.getByRole("checkbox", { name: "2 onions" }).uncheck({ force: true });
  await page.getByRole("button", { name: "Add, with 6 to buy" }).click();
  await page.getByText(/6 ingredients are on your shopping list/).waitFor();
  const plans = await db.shabbosPlan.findMany({ where: { userId: user.id } });
  const list = plans.find(p => p.endsOn === "shopping").data.shopping.map(i => i.text);
  assert.ok(list.includes("1 parsnip") && !list.includes("2 onions") && !list.includes("12 cups water"));
  await page.getByRole("link", { name: "Shopping list" }).click();
  // Removed by mistake, and put back.
  await page.getByRole("button", { name: "Remove 1 parsnip" }).click();
  await page.getByText("Removed 1 parsnip").waitFor();
  assert.equal(await page.getByRole("checkbox", { name: "1 parsnip" }).count(), 0);
  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByRole("checkbox", { name: "1 parsnip" }).waitFor({ state: "attached" });
  await page.getByRole("listitem").filter({ hasText: "1 parsnip" }).getByRole("link", { name: "For Friday Night Chicken Soup" }).click();
  await page.getByRole("heading", { name: "Steps" }).waitFor();
  await page.goto(BASE + "/shabbos?show=meals");
  await page.getByRole("link", { name: "Recipe for Friday Night Chicken Soup" }).click();
  await page.getByRole("heading", { name: "Steps" }).waitFor();
});

test("people write their own recipes, family can see them, and nobody else can", { timeout: 120000 }, async () => {
  const wife = await signedIn("Rivky"), husband = await signedIn("Dovid");
  await wife.page.goto(BASE + "/cookbook");
  await wife.page.getByRole("button", { name: "New" }).click();
  await wife.page.getByRole("button", { name: "Save recipe" }).click();
  await wife.page.getByText(/Give it a name/).waitFor();
  await wife.page.getByLabel("Name").fill("Potato kugel");
  await wife.page.getByLabel("Course", { exact: true }).selectOption("Sides");
  // One at a time, or a whole list pasted in.
  const form = wife.page.getByRole("dialog");
  await form.getByLabel("Amount").fill("1");
  await form.getByRole("button", { name: "1/2", exact: true }).click();
  await form.getByLabel("Measurement").selectOption("tsp");
  await form.getByLabel("Item").fill("sea salt");
  await form.getByRole("button", { name: "Add", exact: true }).click();
  await form.getByRole("button", { name: "Change 1 1/2 tsp sea salt" }).waitFor();
  await form.getByRole("button", { name: "Type or paste a whole list" }).click();
  assert.equal(await form.getByLabel(/^Ingredients/).inputValue(), "1 1/2 tsp sea salt");
  await form.getByLabel(/^Ingredients/).fill("• 6 potatoes\n• 4 eggs");
  await form.getByRole("button", { name: "Add them one at a time" }).click();
  // Still in the boxes when the recipe is saved.
  await form.getByLabel("Amount").fill("2");
  await form.getByLabel("Item").fill("onions");
  await wife.page.getByLabel(/^Steps/).fill("1. Grate.\n2. Bake.");
  await wife.page.getByRole("button", { name: "Save recipe" }).click();
  await wife.page.getByRole("heading", { name: "Ingredients" }).waitFor();
  const saved = await db.recipe.findFirstOrThrow({ where: { userId: wife.user.id } });
  assert.deepEqual([saved.data.ingredients, saved.data.steps], [["6 potatoes", "4 eggs", "2 onions"], ["Grate.", "Bake."]]);

  assert.ok(!(await titles(husband.page)).some(t => t.startsWith("Potato kugel")), "a stranger doesn't see it");
  await db.shabbosShare.create({ data: { memberId: husband.user.id, ownerId: wife.user.id } });
  assert.ok((await titles(husband.page)).includes("Potato kugel / Rivky"));
  assert.equal((await post(husband.page, { action: "change", id: saved.id, recipe: { ...saved.data, title: "Mine" } })).status, 404, "seeing isn't changing");
  assert.equal((await post(husband.page, { action: "remove", id: saved.id })).status, 404);
  assert.equal((await post(wife.page, { action: "add", recipe: { ...saved.data, kind: "pork" } })).status, 400);
  await wife.page.getByRole("button", { name: "Delete" }).click();
  await wife.page.getByRole("button", { name: "Yes, delete" }).click();
  await wife.page.getByLabel("Search recipes").waitFor();
  assert.equal(await db.recipe.count(), 0);
});

test("two dishes that need the same thing make one line on the shopping list", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn("Rivky");
  await page.goto(BASE + "/cookbook");
  await page.getByLabel("Search recipes").waitFor();
  for (const [title, carrots] of [["Carrot kugel", "6 carrots"], ["Tzimmes", "4 carrots"]]) {
    const { status, body } = await post(page, { action: "add", recipe: { title, course: "Sides", kind: "pareve", serves: null, minutes: null, ingredients: [carrots], steps: ["Bake."], note: "" } });
    assert.equal(status, 200);
    await page.goto(BASE + "/cookbook?recipe=" + body.id);
    await page.getByRole("button", { name: "Add to a Shabbos meal" }).click();
    await page.getByRole("button", { name: "Add, with 1 to buy" }).click();
    await page.getByText(/1 ingredient is on your shopping list/).waitFor();
  }
  await page.goto(BASE + "/shopping");
  await page.getByRole("checkbox", { name: "10 carrots" }).waitFor({ state: "attached" });
  await page.getByText("1 to buy").waitFor();
  await page.getByText("2 dishes").click();
  await page.getByRole("link", { name: "For Tzimmes" }).waitFor();
  await page.getByRole("button", { name: "Remove 10 carrots" }).click();
  await page.getByText("Nothing on the list yet.").waitFor();
  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByRole("checkbox", { name: "10 carrots" }).check({ force: true });
  await page.getByText("In the cart (1)").waitFor();
  await page.waitForTimeout(1500); // it saves a moment after a change
  const list = await db.shabbosPlan.findFirstOrThrow({ where: { userId: user.id, endsOn: "shopping" } });
  assert.deepEqual(list.data.shopping.map(i => [i.text, i.done, i.recipe.title]), [["6 carrots", true, "Carrot kugel"], ["4 carrots", true, "Tzimmes"]], "each dish's own amount is kept");
});

// Browsers under test have no on-screen keyboard, so this stands in for one: the part of the screen it leaves is smaller.
const withKeyboard = (page, left) => page.addInitScript((left) => {
  const view = new EventTarget();
  let up = false;
  Object.defineProperties(view, { height: { get: () => up ? left : window.innerHeight }, width: { get: () => window.innerWidth }, offsetTop: { value: 0 }, offsetLeft: { value: 0 }, scale: { value: 1 } });
  Object.defineProperty(window, "visualViewport", { value: view });
  window.keyboard = (next) => { up = next; view.dispatchEvent(new Event("resize")); };
}, left);
test("with a phone's keyboard open, what is being filled in stays in view", { timeout: 120000 }, async () => {
  const { page } = await signedIn("Rivky");
  await withKeyboard(page, 353);
  await page.goto(BASE + "/cookbook");
  await page.getByRole("button", { name: "New" }).click();
  const form = page.getByRole("dialog"), title = form.getByRole("heading", { name: "New recipe" });
  const inView = async (locator, what) => {
    const box = await locator.boundingBox(), bar = await title.boundingBox();
    assert.ok(box.y >= bar.y + bar.height && box.y + box.height <= 353, `${what} is in view: ${JSON.stringify([bar, box])}`);
  };
  const amount = form.getByLabel("Amount"), item = form.getByLabel("Item"), add = form.getByRole("button", { name: "Add", exact: true });
  await amount.focus();
  await page.evaluate(() => window.keyboard(true));
  await amount.fill("6");
  await add.click();
  await inView(form.getByText("What is the 6 for?"), "What is missing");
  for (const name of ["6 carrots", "2 onions", "4 eggs", "3 limes"]) {
    await page.waitForTimeout(500);
    await inView(amount, "Amount"); await inView(item, "Item"); await inView(add, "Add");
    await amount.fill(name.split(" ")[0]);
    await item.fill(name.split(" ")[1]);
    await item.press("Enter");
  }
  await form.getByLabel(/^Steps/).focus();
  await page.waitForTimeout(500);
  await inView(form.getByLabel(/^Steps/), "Steps");
  // It closes, and the button is back at the bottom without losing the place.
  await page.evaluate(() => window.keyboard(false));
  await page.waitForTimeout(500);
  await form.getByLabel(/^Steps/).fill("Mix.");
  await form.getByLabel("Name").fill("Salad");
  await form.getByRole("button", { name: "Save recipe" }).click();
  await page.getByRole("heading", { name: "Ingredients" }).waitFor();
});
